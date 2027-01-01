# Lensku Runtime — AI Agent Technical Reference

> Canonical single-file reference for LLMs & coding agents (`https://lensku.com/llms/runtime.txt`).
> Repository: `https://github.com/milesqi88/lensku-runtime` · Website: `https://lensku.com/runtime/` · License: Apache-2.0 (`LICENSE` + `NOTICE`) · Runtime: Node.js `>= 21` (CommonJS, **0 third-party npm dependencies**, no `npm install`).

---

## 1. Capability & Security Boundaries

### Supported (Wave 1)
- Orthogonal `profile × target` data model (`src/LokiVm/loader.js`):
  - `profiles/<name>/`: browser build + OS/hardware snapshot (10 JSON files + optional `window-descriptors.json`, `proto-arity.json`, `requires.nodeFlags`, `provenance`).
  - `targets/<name>/`: `location`, initial `cookie`, `internalGlobals`, custom `memory` keys, postlude `stubs/*.js`, optional `derived/<profile>.json` (`canvasData`, `webglParams`). Falls back to `target.example.json` if `target.json` is absent.
  - Inline per-run overrides: `config.locationData`, `config.cookie`, `config.initialDom`.
- Zero-dependency CLI (`bin/lensku-runtime.js`: `run`, `list`, `capture`, `verify`) and programmatic API (`index.js`: `runInRuntime`, `createRuntimeCode`, `loadProfileAndTarget`).
- Zero-dependency CDP capture & drift verification (`tools/cdp.js`, `tools/fingerprint-probe.js`, `tools/capture.js`, `tools/verify.js`) using Node 21+ native `fetch` + `WebSocket`.
- Core Web IDL / browser parity invariants:
  - Own-property Symbol `Function.prototype.toString` disguise (`vm_safefunction.js`) + tamper-resistant `lokiVm.invoke` (`Reflect.apply`).
  - Native `Error` preservation (`message`, `stack`, `TypeError instanceof Error`, static members) + optional single-line eval stack shaping (`ErrorStack.js`, auto-enabled when loading a `profile`).
  - `Navigator` with `0` own properties, `Illegal invocation` on prototype getters, same-realm frozen `navigator.languages`, `doNotTrack === null`, `getBattery()` -> `Promise<BatteryManager>`, `NavigatorUAData`.
  - Blink-compatible `CSSStyleDeclaration` (camelCase own props + Proxy kebab-case `in`/`get` named getter without polluting `Object.getOwnPropertyNames`).
  - `HTMLIFrameElement.contentWindow` lifecycle (`null` before attach -> `[object Window]` while attached -> `null` after `removeChild`).
  - `document.all` `[[IsHTMLDDA]]` via `%GetUndetectable()` when Node runs with `--allow-natives-syntax` (gracefully omitted without flag).
  - Multi-key `document.cookie` jar, `Element.prototype.id` reflection, `InitialDom` + `NodeTree` + `XPath`/`querySelectorAll` subset, `HTMLAnchorElement` URL resolution + dynamic `baseURI`, `Canvas2DComplete` + data-driven Canvas/WebGL, virtual-clock `Timers` (`lokiVm.runTimers()`), in-memory `IDBFactory`, synchronous same-realm `Worker`/`Blob`/`OffscreenCanvas`, `SecureContextAPIs` (`caches`, `serviceWorker`, `mediaDevices`, `storage`, `permissions`, `IdleDetector`), empty `Storage`, neutral `OfflineAudioContext`, `XMLHttpRequest` recorder (`window.xhrResult`), `Location` recorder (`window.__navigations`).
  - Strict post-stub parity pipeline: `ErrorStack` -> `WindowFlags` -> `SealNames` -> `WindowAlign` -> `FnArity` -> `ZFinalize` -> `NativeShape`.
- Partial-state retention on thrown scripts: `error.runtimeContext` (alias `error.lokiCtx`) preserves VM state (e.g., `document.cookie`) written before throwing.

### Explicit Non-Goals (Wave 1)
- **Not a security sandbox**: `node:vm` is NOT safe for untrusted/malicious JS (`SECURITY.md`). Isolate untrusted inputs in an unprivileged container/microVM with no secrets or network.
- **No built-in HTTP server** (Wave 1 is strictly library + CLI; 0 third-party npm deps).
- **No real layout/CSS cascade/pixel rasterization** (Canvas/WebGL pixels come from `canvasData`/`webglParams` or 1×1 neutral PNG).
- **No real network I/O** (`XMLHttpRequest` records URLs only; no live `fetch`/WS client inside VM).
- **No multi-threaded/isolated Worker realms** (`Worker.js` runs synchronously in the main VM realm) and **no auto-draining timers** (must call `lokiVm.runTimers()`).
- **Incomplete dynamic DOM tree & legacy element own props**: `NodeTree` tracks `InitialDom` `head`/`body` children; some legacy element factories (`a`/`body`/`div`/`span`/`canvas`) still set own props; no event capture/bubbling phases.
- **Placeholder-only Observers & SubtleCrypto**: `ResizeObserver`/`IntersectionObserver`/`PerformanceObserver`/`ReportingObserver` are `WindowAlign` constructor placeholders only; `SubtleCrypto` has no `digest`/`encrypt` methods.

---

## 2. Standard 4-Step Agent Debugging & Parity Loop

```bash
# Step 1: Verify runtime health & list profiles/targets (zero npm install)
node bin/lensku-runtime.js list --json
npm test && npm run verify:local

# Step 2: Execute target script and capture structured output (or partialCookie on throw)
node bin/lensku-runtime.js run <script.js> --profile _example --target _example --pick __out__ --json
# If script inspects document.all, prepend --allow-natives-syntax:
node --allow-natives-syntax bin/lensku-runtime.js run <script.js> --pick __out__ --json

# Step 3: If script fails or returns wrong output, trace missing APIs with --proxy (OMIT --json!)
node bin/lensku-runtime.js run <script.js> --proxy

# Step 4: Fix missing data/stubs cleanly & re-verify
# - Browser/host facts drifted? -> capture/verify real local profile via CDP:
node bin/lensku-runtime.js capture <profile-name>
node bin/lensku-runtime.js verify <profile-name>
# - Target-specific globals/location/cookie/initialDom? -> put in local gitignored targets/<name>/target.json + stubs/*.js
# - Re-run clean structured check (OMIT --proxy):
node bin/lensku-runtime.js run <script.js> --profile <profile> --target <target> --pick __out__ --json
```

---

## 3. Symptom → Flag / Action Decision Table

| Observed Symptom | Cause | Action / Fix |
|---|---|---|
| `profile "<n>" 要求 node 带这些参数... --allow-natives-syntax` | `manifest.requires.nodeFlags` requires V8 natives flag | Run `node --allow-natives-syntax ...` |
| `typeof document.all` check fails or `verify:local` Group 7 `SKIP` | Running without `--allow-natives-syntax` | Pass `--allow-natives-syntax` before script path |
| Script throws `TypeError` or silently takes wrong branch | Missing Web API or `undefined` property read | Run `node bin/lensku-runtime.js run <file> --proxy` (without `--json`), inspect `get: ... \|\| undefined` lines |
| `JSON.parse` fails when using `--proxy --json` | `vm_proxy.js` logs traces to `stdout` via `console.log` | Never combine `--proxy` and `--json`; trace first, then verify with `--json` alone |
| Script throws partway, need cookie written before throw | `runner.js` attaches `err.runtimeContext` | Read `partialCookie` from `--json` output (exit 1) or `err.runtimeContext.document.cookie` in JS API |
| `setTimeout` / `rAF` / `indexedDB.open` callbacks never fire | `Timers.js` virtual queue does not auto-drain | Call `lokiVm.runTimers({ maxTicks: 5000, maxVirtualMs: 10000 })` via `after` or `--expr` |
| Output silently differs from live Chrome after OS/monitor/Chrome update | Profile drift (`screen`, `dpr`, `jsHeapSizeLimit`, `window` names) | Run `node bin/lensku-runtime.js verify <name>` (exit `1` on drift) then `capture <name>` |
| `performance.memory` is `undefined` | No `perf-memory.json` supplied in profile | Capture live profile or supply `lokiVm.memory.performanceMemory` |
| Host `assert.deepStrictEqual` fails on VM array with identical values | Cross-realm `Array.prototype` mismatch | Wrap with `Array.from(arr)` or JSON round-trip in host code |
| Custom target stub pollutes `Object.keys(window)` count | Top-level `var` in `targets/<t>/stubs/*.js` | Add symbol name(s) to `target.json#internalGlobals` (or push to `lokiVm.memory.internalGlobals`) |

---

## 4. Exact CLI Commands & `--json` Schemas (`bin/lensku-runtime.js`)

### Subcommands
- `node [--allow-natives-syntax] bin/lensku-runtime.js run [<file.js|->] [-e|--eval <code>] [--profile <name>] [--target <name>] [--pick <globalName>] [--expr <jsExpr>] [--proxy] [--print] [--json]`
  - Defaults: `--profile _example`, `--target _example`, `--proxy false`, `--print false`, `--json false`.
  - Precedence: `--expr` appends `globalThis.__lensku_cli_expr__ = (<expr>);` and overrides `--pick`.
  - If `<file.js>` or `-` AND `-e` are both given, `-e` is appended after file/stdin.
- `node bin/lensku-runtime.js list [--json]`
- `node bin/lensku-runtime.js capture <name> [--cdp http://localhost:9222] [--provenance '<json>']`
- `node bin/lensku-runtime.js verify <name> [--cdp http://localhost:9222] [--provenance-hash '<hash>']`

### `--json` Schemas
```jsonc
// list --json (exit 0)
{ "profiles": ["_example"], "targets": ["_example"] }

// run --json success (exit 0)
{
  "ok": true,
  "profile": "_example",
  "target": "_example",
  "picked": "__out__",           // string | null (when null, result is { href, cookie, title })
  "result": { /* picked value or { href, cookie, title } */ }
}

// run --json failure (exit 1)
{
  "ok": false,
  "profile": "_example",
  "target": "_example",
  "error": "error message",
  "partialCookie": "k=v"         // string | null (extracted from err.runtimeContext.document.cookie)
}
```

---

## 5. Programmatic Node.js API (`index.js`) & Config Switches

### Exported Functions
- `createRuntimeCode(config?, prelude?) -> string`
- `runInRuntime({ file?, code?, sandbox?, config?, prelude?, after?, pick?, filename? }) -> ctx | pickedValue`
  - On throw: attaches `error.runtimeContext = ctx` and `error.lokiCtx = ctx` before rethrowing.
- `loadProfileAndTarget(config?) -> { prelude: string, postlude: string, report: object }`

### `config` Fields (`lokiVm.memory.config.*` & Data Axes)
| Key | Type / Default | Behavior |
|---|---|---|
| `profile` | `string` (`undefined`) | Loads `profiles/<name>/` JSON files; validates `manifest.requires.nodeFlags`; sets `reshapeErrorStack = true` |
| `target` | `string` (`undefined`) | Loads `targets/<name>/target.json` (fallback `target.example.json`), optional `derived/<profile>.json`, and postlude `stubs/*.js` |
| `locationData` | `object` (`undefined`) | Shallow-merged onto target `location` (per-run override) |
| `cookie` | `string` (`undefined`) | Initial `document.cookie` string (per-run override) |
| `initialDom` | `Array<{tag, parent, attrs}>` | Builds initial `<meta>`/`<script>` elements into `domTree.{head,body}` + live `getElementsByTagName` |
| `proxy` | `boolean` (`false`) | Enables ES `Proxy` `get`/`set` `console.log` tracing on core host objects (`vm_proxy.js`) |
| `print` | `boolean` (`false`) | Writes `lokiVm.memory.config.print` (**note**: `vm_print.js` is currently an empty placeholder in Wave 1; use `proxy: true` for logs) |
| `hasOwnPropertyDebug` | `boolean` (`true`) | **Reserved no-op** in Wave 1 (`hasOwnProperty` hook is commented out in `vm_proxy.js`) |
| `hideInternals` | `boolean` (`true`) | Controls `ZFinalize.js` window internal symbol hiding |
| `nativeShape` | `boolean` (`!== false`) | Controls `NativeShape.js` shorthand-method wrapping (strips `.prototype`/`.arguments`/`.caller` on lowercase methods) |
| `reshapeErrorStack` | `boolean` (`false`, auto `true` w/ `profile`) | Controls `ErrorStack.js` single-line eval stack formatting |
| `idbDelay` | `number` (`2`) | Virtual ms delay for `IDBFactory.js` event dispatch via `Timers.js` |

---

## 6. Bootstrap Order & Key Memory Injection Points

### Strict Assembly Pipeline (`src/LokiVm/lokiVm.node.js`)
1. `tools/*` (`vm_memory` -> `vm_safefunction` -> `vm_print` -> `vm_proxy` -> `vm_tools` -> `vm_plugins` -> `vm_end`)
2. `config` assignments (`JSON.stringify`)
3. `loader.build(config).prelude` (`profile` -> `target` + `derived` -> inline overrides)
4. 52 `browser/*.js` + 16 `HTMLElements/*.js` (each separated by `;` against ASI)
5. Strict finalize chain: `ErrorStack` -> `WindowFlags` -> `SealNames` -> `WindowAlign` -> `FnArity` -> `ZFinalize` -> `NativeShape`
6. `data.postlude` (`targets/<name>/stubs/*.js`) + `prelude` arg

### Key `lokiVm.memory.*` Injection Keys
- From `profile`: `navigatorData`, `screenData`, `windowMetrics`, `computedStyle`, `computedStyleNames`, `computedStyleOrder`, `PluginArray.temp`, `performanceMemory`, `webglData`, `browserWindowNames`, `windowDescriptors`, `protoArity`.
- From `target` / `derived` / runtime: `locationData`, `cookie`, `initialDom`, `canvasData` (`{ toDataURL, bySize }`), `webglParams`, `internalGlobals`, `documentData`, `historyData`, `batteryData`, `localStorageData`, `sessionStorageData`, `elementByIdOverrides`, `stackSource`, `audioChannelData`, `audioChannelLength`.
- Diagnostic outputs inside VM: `window.xhrResult` (opened XHR URLs), `window.__navigations` (recorded location navigations), `lokiVm.memory.documentAllAvailable`, `lokiVm.memory.windowAlignReport`, `lokiVm.memory.zfinalizeReport`, `lokiVm.memory.nativeShapeReport`, `lokiVm.memory.fnArityReport`.

---

## 7. Verification Commands & Lensku Ecosystem Handoff

```bash
# Built-in offline verification (< 2s, zero network, zero npm install)
npm test                      # test/env-smoke.js (15 checks) + test/cli-smoke.js (4 checks)
npm run verify:local          # examples/local-verify/run.js (8/8 groups PASS)
npm run verify:local:standard # examples/local-verify/run.js (7 PASS / 1 SKIP, exit 0)
```

- **Script heavily obfuscated before replay?** -> Deobfuscate first with `milesqi88/lensku-ast` (`https://lensku.com/llms/ast.txt`).
- **Need engine-level ground-truth API telemetry from Chromium?** -> Capture with `milesqi88/lensku-lab`.
- **Need full live Chromium automation?** -> Run `milesqi88/lensku-browser`.
