# Lensku Runtime Architecture & Design Principles

> **Target Repository**: `milesqi88/lensku-runtime` (`Apache License 2.0`) · **Runtime**: Node.js `>= 21` · **Third-Party npm Dependencies**: `0`

Lensku Runtime is a pragmatic, zero-dependency Node.js browser environment emulation and local script parity testing runtime. It was built from years of practical web data-engineering experience and open-sourced under Apache-2.0 so developers, researchers, and AI coding agents can run, inspect, and debug browser-dependent JavaScript offline without dragging a full headless browser or heavy dependency tree into every inner loop.

---

## 1. Engineering Philosophy: Pragmatism Over Spec Theater

Most browser-emulation failures in practice do **not** crash with a loud `ReferenceError`. Instead, they fail **silently**:

- `navigator.languages` comes from the host JSON realm, passes `Array.isArray`-like string checks, and quietly fails `Object.getPrototypeOf(langs) === Array.prototype`.
- A stub function is defined anonymously (`proto.foo = function(){}`), so `Function.prototype.toString.call(fn)` returns `"function () { [native code] }"` instead of `"function foo() { [native code] }"`.
- A stub method carries `.prototype`, `.arguments`, and `.caller` own properties because it was declared as a normal `function`, whereas real browser methods only expose `["length", "name"]`.
- A profile captured on one monitor drifts silently after a display-scaling or Chromium update (`screen.width`, `devicePixelRatio`, `performance.memory.jsHeapSizeLimit`, or `Object.getOwnPropertyNames(window).length`).

Lensku Runtime is designed around four pragmatic rules derived directly from those failure modes:

1. **Data-Driven Parity, Never Guesswork**: Machine- and build-dependent values (window property lists, descriptor signatures, CSS computed style names, `performance.memory`, WebGL strings, plugins) are captured directly from a real browser via CDP rather than hand-typed from MDN.
2. **Prefer Honest Absence Over Fake Objects**: When host-specific facts are not supplied (for example, `performance.memory` without `perf-memory.json`, or `document.all` without `--allow-natives-syntax`), the runtime returns `undefined` or omits the slot rather than fabricating an obviously fake placeholder.
3. **Zero-Instrumentation Observation**: The CDP probe (`tools/fingerprint-probe.js`) is strictly read-only. Mutating host objects or wrapping DOM instances in `Proxy` inside a live browser triggers Web IDL brand-check failures and pollutes the ground-truth baseline.
4. **Zero Third-Party npm Dependencies**: The entire runtime, CLI, and CDP client use only Node.js `>= 21` built-ins (`node:vm`, `fs`, `path`, `child_process`, native `fetch`, and `WebSocket`). Cloning the repository is sufficient to run everything in under two seconds.

### Why `node:vm` Instead of `jsdom` or `happy-dom`?

`jsdom` and `happy-dom` are built for DOM unit testing and HTML rendering fidelity. They ship large dependency graphs, expose non-Chromium prototype shapes, omit V8/Blink-specific observables (`window.chrome`, `performance.memory`, Blink's kebab-case `CSSStyleDeclaration` named property getter, 6-bit `window` descriptor signatures, `document.all` `[[IsHTMLDDA]]`), and make it difficult to control `window` own-property counts down to exact parity.

Lensku Runtime intentionally trades away layout/CSS cascade rendering in exchange for:
- Millisecond startup in pure `node:vm` with zero `npm install`;
- Exact control over `window` own/enumerable property counts, descriptor signatures, function arity (`fn.length`), native method shape, and `Function.prototype.toString`;
- Clean separation between browser environment facts (`profile`) and per-run execution context (`target`).

---

## 2. Orthogonal `profile × target` Architecture

A common mistake in ad-hoc Node emulation scripts is coupling browser environment facts with target URL/cookie/stub configuration in a single file. That breaks immediately when testing a second target on the same machine or when OS display scaling changes.

Lensku Runtime splits data along **two orthogonal axes** implemented in [`src/LokiVm/loader.js`](../src/LokiVm/loader.js):

```text
profiles/<profile>/                targets/<target>/
  manifest.json                      target.json (or target.example.json)
  navigator.json                     stubs/*.js
  screen.json                        derived/<profile>.json   <-- cross-product
  window.json
  window-names.json
  window-descriptors.json (opt)
  proto-arity.json        (opt)
  navigator-names.json
  computed-style.json
  plugins.json
  perf-memory.json
  webgl.json
          \                               /
           v                             v
         src/LokiVm/loader.js :: build(config)
           |
           +--> prelude  (lokiVm.memory.* assignments; profile first, target second, inline overrides last)
           +--> postlude (targets/<target>/stubs/*.js; loaded after all generic stubs & ZFinalize)
           +--> report   (loaded artifacts & provenance metadata)
```

### Axis Responsibilities

| Axis | Storage | Bound To | Key Contents | Git Hygiene |
|---|---|---|---|---|
| **`profile`** | `profiles/<name>/` | Browser build + hardware + OS settings | `navigator`, `screen`, `window` metrics & descriptors, `CSSStyleDeclaration` values/names/order, `plugins`, `performance.memory`, `webgl`, `timezone`, `requires.nodeFlags`, opaque `provenance` | Real profiles ignored by `profiles/.gitignore`; only `_example/` is tracked |
| **`target`** | `targets/<name>/` | Execution context & test target | `location`, initial `cookie`, `internalGlobals`, arbitrary `memory` keys, optional postlude `stubs/*.js`, optional default `profile` | Real `target.json` ignored by `targets/.gitignore`; only `target.example.json` and `_example/` are tracked |
| **`derived`** | `targets/<target>/derived/<profile>.json` | Cross-product (`target × profile`) | Renderer- and drawing-dependent outputs: `canvas` (`toDataURL` / `bySize`), `webgl.getParameter` recorded values | Local/ignored alongside real targets |

### Precedence Order Inside `loader.build(config)`

1. Resolve `target` manifest first (`target.json`, falling back to `target.example.json` so `_example` works out of the box after a fresh clone) to read any default `target.profile`.
2. Determine `profileName = config.profile || targetLoaded.profile`.
3. **Load `profile` prelude first**: validates `manifest.requires.nodeFlags` against `process.execArgv` (failing fast if a required flag like `--allow-natives-syntax` is missing), emits `lokiVm.memory.*` assignments, and automatically sets `lokiVm.memory.config.reshapeErrorStack = true`.
4. **Load `target` prelude second**: loads optional `derived/<profile>.json` (`canvasData`, `webglParams`), then emits `locationData`, `cookie`, `internalGlobals`, and custom `t.memory.*` keys so target settings cleanly override profile defaults.
5. **Apply inline runtime overrides last**: `config.locationData` (shallow-merged onto target `location`), `config.cookie`, and `config.initialDom`. Per-run values such as query parameters, session cookies, or dynamic `<meta>`/`<script>` elements should always be passed here rather than hardcoded into files.

---

## 3. Seven-Stage Bootstrap & Alignment Pipeline

[`src/LokiVm/lokiVm.node.js`](../src/LokiVm/lokiVm.node.js) concatenates the entire browser runtime into a single source string executed inside `node:vm`. Every concatenated browser module is separated by an explicit semicolon (`\r\n;\r\n`) to prevent JavaScript Automatic Semicolon Insertion (ASI) hazards when one file ends with an assignment expression and the next begins with an IIFE `(function(){ ... })()`.

```text
Stage 1: Core Tools          src/LokiVm/tools/tools.node.js
                             vm_memory -> vm_safefunction -> vm_print -> vm_proxy -> vm_tools -> vm_plugins -> vm_end
Stage 2: Config Overrides    lokiVm.memory.config.<key> = JSON.stringify(config[key])
                             (excludes data keys: profile, target, locationData, cookie)
Stage 3: Data Prelude        loader.build(config).prelude (profile -> target -> inline overrides)
Stage 4: Web API Stubs       52 browser/*.js modules + 16 HTMLElements/*.js modules
                             (CSSOM -> EventTarget/Node/Element/HTMLElement -> URL/Observer/Crypto/SecureContext/Worker
                              -> Window/Timers/Location/Navigator/History/Screen/Storage/Image/XHR/Audio/Plugins
                              -> HTMLElements + Canvas2DComplete -> Document/DocumentURL/DocumentAll
                              -> ElementIdentity -> NodeTree -> XPath -> InitialDom)
Stage 5: Parity & Finalize   Strict 7-step ordering:
                             1) ErrorStack.js   — optional single-line eval stack shaping
                             2) WindowFlags.js  — exact booleans/nulls & delete leaked SharedArrayBuffer
                             3) SealNames.js    — assign missing fn.name + re-apply safefunction
                             4) WindowAlign.js  — align window own names & 6-bit descriptor signatures
                             5) FnArity.js      — fix fn.length on window & prototype methods
                             6) ZFinalize.js    — enforce window topology & hide internal globals
                             7) NativeShape.js  — wrap lowercase methods to drop .prototype/.arguments/.caller
Stage 6: Target Postlude     data.postlude (targets/<target>/stubs/*.js) + optional prelude string
Stage 7: Script Execution    src/runner.js executes bootstrap + target script + optional after snippet
```

### Why Stage 5 Ordering Is Strict

Each pass in Stage 5 depends on invariants produced by the previous pass:

- **`WindowFlags` before `WindowAlign`**: `WindowFlags` sets concrete primitive values (`isSecureContext = true`, `crossOriginIsolated = false`, `opener = null`, `closed = false`) and hides Node's `SharedArrayBuffer`. Running before `WindowAlign` ensures `WindowAlign` only reconciles descriptor attributes instead of filling missing names with empty function/object placeholders.
- **`SealNames` before `WindowAlign` & `NativeShape`**: Fills missing `fn.name` on anonymous data-property functions across `window` constructors/prototypes and key instances (`document`, `navigator`, `location`, `screen`, `history`), while intentionally skipping `constructor`, `prototype`, `caller`, `callee`, `arguments`, and accessor properties (avoiding getter side effects and preventing `Function.prototype` pollution).
- **`FnArity` after `WindowAlign`, before `NativeShape`**: `WindowAlign` may synthesize missing global functions from `window-descriptors.json`; `FnArity` then adjusts `fn.length` across both `window` and prototypes (`proto-arity.json`) before `NativeShape` clones `fn.length` onto shorthand wrappers.
- **`ZFinalize` before `NativeShape`**: `ZFinalize` replaces `Object.getOwnPropertyNames`, `Object.keys`, `Object.entries`, and `Object.values` on `window` to filter hidden internal globals. Running `NativeShape` last ensures even those replaced helpers have clean native method shape (`["length", "name"]`).

---

## 4. Unified Execution & Exception Context Retention (`src/runner.js`)

[`src/runner.js`](../src/runner.js) (`runTarget`, publicly exported as `runInRuntime` from [`index.js`](../index.js)) provides a single execution path so callers do not drift on context creation or error handling:

1. Creates a shallow sandbox (`Object.assign({}, options.sandbox)`) and calls `vm.createContext(ctx)`.
2. Loads target code from `options.file` (absolute or relative to `src/`) and/or inline `options.code`.
3. Builds bootstrap code via `LokiVm.run(options.config, options.prelude)`.
4. Executes `lokiVmCode + targetCode + after` inside `vm.runInContext(..., ctx, { filename })`.
5. **Partial-State Preservation on Exception**: If the evaluated script throws partway through execution, `runner.js` attaches the live VM context to the thrown error object before rethrowing:
   ```js
   e.lokiCtx = ctx;
   e.runtimeContext = ctx;
   ```
   This lets callers and the CLI (`bin/lensku-runtime.js run ... --json`) inspect partial side effects produced before the error—most commonly `document.cookie`, `window.xhrResult`, or `window.__navigations`—instead of losing all diagnostic state.

---

## 5. Internal Symbol Hiding (`ZFinalize.js`)

Running browser stubs as top-level `var` declarations inside `node:vm` creates own properties on the global `window` object (`lokiVm`, `cSSStyleDeclaration`, `element`, `pluginArray`, `ctx`, `wrc`, etc.). Scripts that inspect `Object.getOwnPropertyNames(window)`, `Object.keys(window)`, or `for (var k in window)` immediately observe inflated counts if those internal bindings remain visible.

[`src/LokiVm/browser/ZFinalize.js`](../src/LokiVm/browser/ZFinalize.js) handles this in two layers (controlled by `config.hideInternals`, default `true`):

1. **Window Topology**: Enforces top-level browsing context identity (`window.self = window.top = window.parent = window.frames = window`, `window.length = 0`, `window.opener = null`).
2. **Dynamic Non-Enumerable Hiding (Hide, Never Delete)**:
   - Maintains an explicit list `lokiVm.memory.internalGlobals` (which `WindowAlign.js` and target `stubs/*.js` can append to).
   - When `windowDescriptors` is present from a profile, dynamically discovers every configurable enumerable own property on `window` that is absent from the real browser profile and redefines it with `enumerable: false` so `for...in`, `Object.keys`, object spread, and `JSON.stringify` exclude it naturally.
   - Wraps `Object.getOwnPropertyNames`, `Object.keys`, `Object.entries`, and `Object.values` for `o === window` to filter out all names in `internalGlobals`.
   - **Why hide instead of `delete`?** Deleting non-profile globals breaks caller-injected sandbox variables and lazy internal references across stubs. Hiding preserves runtime execution while keeping enumeration counts aligned.

---

## 6. Security Boundary

As documented in [`SECURITY.md`](../SECURITY.md):

> **`node:vm` is NOT a security sandbox and MUST NOT be used to execute untrusted or potentially malicious JavaScript.**

Code inside `node:vm` can escape to the host Node.js process through prototype chains, error objects, host callbacks, or V8 internals. In addition, the optional `--allow-natives-syntax` flag exposes V8 internal intrinsics (`%GetUndetectable()`).

- Wave 1 deliberately ships **no built-in HTTP server** and **zero third-party network/server dependencies** to avoid exposing an unauthenticated remote code execution surface.
- When evaluating untrusted third-party scripts, always run Lensku Runtime inside a disposable, unprivileged container or microVM with restricted filesystem, environment, and network access.

---

## Related Documentation

- [`webidl-parity-and-tracing.md`](webidl-parity-and-tracing.md) — Complete Web IDL implementation matrix, Proxy tracing mechanics, and Wave 1 boundaries.
- [`cli-api-and-cdp.md`](cli-api-and-cdp.md) — Zero-dependency CLI, Node.js API, CDP profile capture/verify tools, and troubleshooting.
- [`profiles-and-targets.md`](profiles-and-targets.md) — Quick reference for the `profile × target` data model.
- [`ai-reference.md`](ai-reference.md) — Single-file AI agent technical reference.
