# CLI, Programmatic API & CDP Profile Guide

> **Prerequisites**: Node.js `>= 21` · **Zero `npm install`** · **License**: Apache-2.0

This manual covers all commands in the zero-dependency CLI (`bin/lensku-runtime.js`), the Node.js programmatic API (`index.js`), the zero-dependency CDP profile capture/drift workflow (`tools/`), and common troubleshooting scenarios.

---

## 1. Zero-Dependency CLI (`bin/lensku-runtime.js`)

The CLI requires no installation and can be invoked directly via `node bin/lensku-runtime.js` (or `npm run cli -- ...`, or `lensku-runtime` if linked via `package.json#bin`).

### 1.1 Command Overview

| Command | Purpose | Exit Codes |
|---|---|---|
| `run [<file.js\|->] [options]` | Execute a JS file, `stdin` (`-`), inline `-e` code, and/or `--expr` inside the emulated browser environment | `0` success, `1` error / thrown script |
| `list [--json]` | List non-hidden directories under `profiles/` and `targets/` | `0` |
| `capture <name> [--cdp <url>] [--provenance <json>]` | Capture a browser profile snapshot via CDP (`tools/capture.js`) | `0` success, `1` error |
| `verify <name> [--cdp <url>] [--provenance-hash <hash>]` | Compare stored profile against a live browser (`tools/verify.js`) | `0` no drift, `1` drift or error |
| `--help` / `-h` | Print CLI usage summary | `0` |

> **Enabling `document.all` (`[[IsHTMLDDA]]`) with the CLI**: Pass Node's V8 flag before the script path:
> `node --allow-natives-syntax bin/lensku-runtime.js run ...`

### 1.2 `run` Options

| Flag | Default | Description |
|---|---|---|
| `<file.js>` or `-` | *(optional)* | Read input JS from a file path (resolved relative to `process.cwd()`) or from `stdin` (`-`). Can be combined with `-e` (appended after file/stdin). |
| `-e`, `--eval <code>` | *(optional)* | Inline JavaScript snippet to execute. |
| `--profile <name>` | `_example` | Profile directory name under `profiles/`. |
| `--target <name>` | `_example` | Target directory name under `targets/`. |
| `--pick <globalName>` | *(none)* | Extract `ctx[globalName]` as the output value. |
| `--expr <jsExpr>` | *(none)* | Append `globalThis.__lensku_cli_expr__ = (<jsExpr>);` after the script and return that value (takes precedence over `--pick`). |
| `--proxy` | `false` | Enable `Proxy`-based `get`/`set` access logging on core host objects (writes to `stdout` via `console.log`). |
| `--print` | `false` | Set `lokiVm.memory.config.print = true` (currently a reserved placeholder in `vm_print.js`; use `--proxy` for live access logs). |
| `--json` | `false` | Emit structured JSON to `stdout` (recommended for AI agents and scripts). Avoid combining `--proxy` with `--json` because proxy `console.log` lines precede the JSON output. |

### 1.3 `--json` Output Contracts

#### `list --json`
```json
{
  "profiles": ["_example"],
  "targets": ["_example"]
}
```

#### `run --json` (Success, exit code `0`)
When `--pick` or `--expr` is supplied:
```json
{
  "ok": true,
  "profile": "_example",
  "target": "_example",
  "picked": "__out__",
  "result": {
    "href": "https://example.com/some/page?a=1",
    "navOwn": 0,
    "body": "BODY"
  }
}
```

When neither `--pick` nor `--expr` is supplied, `picked` is `null` and `result` returns a default summary object:
```json
{
  "ok": true,
  "profile": "_example",
  "target": "_example",
  "picked": null,
  "result": {
    "href": "https://example.com/some/page?a=1",
    "cookie": "demo=1",
    "title": ""
  }
}
```

#### `run --json` (Thrown Script / Error, exit code `1`)
If the evaluated script throws after mutating `document.cookie`, `partialCookie` is still extracted from `err.runtimeContext.document.cookie`:
```json
{
  "ok": false,
  "profile": "_example",
  "target": "_example",
  "error": "boom",
  "partialCookie": "cli_err_cookie=1"
}
```
(`partialCookie` is `null` if no cookie was written or context creation failed before execution.)

### 1.4 CLI Examples

```bash
# 1. List available profiles and targets
node bin/lensku-runtime.js list --json

# 2. Run inline snippet and extract a global object
node bin/lensku-runtime.js run \
  -e "window.__out__ = { href: location.href, navOwn: Object.getOwnPropertyNames(navigator).length, body: document.body.tagName };" \
  --pick __out__ --json

# 3. Pipe script from stdin and evaluate an expression
echo 'window.__val__ = navigator.languages.length > 0 ? "ok" : "bad";' \
  | node bin/lensku-runtime.js run - --expr "window.__val__" --json

# 4. Run with V8 natives syntax to enable document.all [[IsHTMLDDA]]
node --allow-natives-syntax bin/lensku-runtime.js run \
  -e "window.__all__ = { type: typeof document.all, looseNull: document.all == null, len: document.all.length };" \
  --pick __all__ --json

# 5. Trace missing Web APIs via Proxy (omit --json)
node bin/lensku-runtime.js run path/to/script.js --proxy
```

---

## 2. Node.js Programmatic API (`index.js`)

[`index.js`](../index.js) exports three functions with zero third-party dependencies:

### 2.1 `runInRuntime(options)`
Creates a fresh `node:vm` context, loads the assembled browser environment, executes your script, and returns either the VM context or a picked value.

```js
'use strict';

const { runInRuntime } = require('./index.js');

const out = runInRuntime({
  // file: 'path/to/script.js',        // optional; absolute or relative to src/
  code: `
    document.cookie = 'demo=1; path=/';
    window.__result__ = {
      href: location.href,
      origin: window.origin,
      cookie: document.cookie,
      languagesFrozen: Object.isFrozen(navigator.languages)
    };
  `,
  sandbox: { __seed__: 'example-seed' }, // optional host globals injected into VM
  config: {
    profile: '_example',
    target: '_example',
    locationData: { href: 'https://example.com/custom?x=1', search: '?x=1', pathname: '/custom' },
    cookie: 'existing=1',
    initialDom: [
      { tag: 'meta', parent: 'head', attrs: { id: 'meta-1', content: 'payload' } },
      { tag: 'script', parent: 'head', attrs: { src: 'https://example.com/app.js' } }
    ],
    proxy: false,
    print: false,
    hideInternals: true
  },
  prelude: '',                          // optional JS appended after runtime setup, before target code
  after: 'lokiVm.runTimers({ maxTicks: 1000, maxVirtualMs: 5000 });', // optional post-execution snippet
  pick: '__result__',                   // property name string, extractor function (ctx) => val, or omit for full ctx
  filename: 'parity-check.js'           // virtual filename in stack traces
});

console.log(out);
```

**Handling Partial State on Thrown Errors**:
```js
try {
  runInRuntime({
    code: 'document.cookie = "step1=done"; throw new Error("step2_failed");',
    config: { profile: '_example', target: '_example' }
  });
} catch (err) {
  console.error(err.message);                       // "step2_failed"
  console.log(err.runtimeContext.document.cookie);  // "step1=done"
}
```

> **Note on Cross-Realm Values**: Arrays or objects created inside `node:vm` inherit from the VM realm's `Array.prototype` / `Object.prototype`. When using Node's `assert.deepStrictEqual` in host tests, normalize VM arrays with `Array.from(vmArr)` or `JSON.parse(JSON.stringify(val))`.

### 2.2 `createRuntimeCode(config, prelude)`
Returns the full concatenated JavaScript bootstrap string without creating a VM context. Useful when you want to manage `vm.createContext` / `vm.Script` caching yourself.

```js
const vm = require('vm');
const { createRuntimeCode } = require('./index.js');

const ctx = { console };
vm.createContext(ctx);
ctx.global = ctx;
vm.runInContext(createRuntimeCode({ profile: '_example', target: '_example' }), ctx, { filename: 'bootstrap' });
```

### 2.3 `loadProfileAndTarget(config)`
Resolves `profile` and `target` definitions without assembling the browser stubs. Returns `{ prelude, postlude, report }`.

---

## 3. Zero-Dependency CDP Profile Capture & Drift Verification (`tools/`)

The `tools/` directory uses only Node.js `>= 21` native `fetch` and `WebSocket` (no Playwright or Puppeteer required).

### 3.1 How the CDP Pipeline Works
- [`tools/cdp.js`](../tools/cdp.js): Opens a clean `about:blank` tab via `PUT <cdp>/json/new?about:blank`, connects over WebSocket (`Runtime.enable` + `Runtime.evaluate` with 30s timeout), and closes the temporary tab on `cdp.close()`.
- [`tools/fingerprint-probe.js`](../tools/fingerprint-probe.js): Strictly read-only, zero-instrumentation probe shared by both `capture.js` and `verify.js` so capture and verification always measure the exact same observables:
  - `navigator` (including `languages` and `userAgentData`)
  - `screen` (including `orientationType`) and `window` metrics (`innerWidth`/`outerHeight`/`devicePixelRatio`/etc.)
  - `windowNames` (`own`, `keys`), `documentNames`, `navigatorNames` (`own`, `protoOwn`)
  - `windowDescriptors` (with 6-bit descriptor signature `sig` and `valueType` / `fnName`)
  - `computedStyle` (`values`, `names`, `order`, `ownCount`, `keysCount`, `protoOwn`)
  - `plugins` and `MimeTypes`
  - `performanceMemory` (`jsHeapSizeLimit`, `totalJSHeapSize`, `usedJSHeapSize`)
  - `webgl` (`vendor`, `renderer`, `version`, `shadingLanguageVersion`, `unmaskedVendor`, `unmaskedRenderer`, `extensions`)
  - `meta` (`timezone`, `timezoneOffset`, `chromeVersion`, `userAgent`, `isSecureContext`, `chromeKeys`)

### 3.2 Capturing a Profile (`tools/capture.js`)

```bash
# 1. Launch local Chrome/Chromium with remote debugging enabled
chrome --remote-debugging-port=9222

# 2. Capture snapshot into profiles/<name>/ (gitignored)
node bin/lensku-runtime.js capture my-chrome
# Or directly:
node tools/capture.js my-chrome --cdp http://localhost:9222

# Optional: attach opaque provenance metadata from an external browser manager
node tools/capture.js my-chrome \
  --cdp http://localhost:9222 \
  --provenance '{"source":"local-manager","id":"dev-01","hash":"sha256:..."}'
```

Captured files under `profiles/<name>/`:
`manifest.json`, `navigator.json`, `screen.json`, `window.json`, `window-names.json`, `window-descriptors.json`, `navigator-names.json`, `computed-style.json`, `plugins.json`, `perf-memory.json`, `webgl.json`.

Re-capturing an existing profile automatically preserves manually maintained `manifest.requires` (e.g., `nodeFlags: ["--allow-natives-syntax"]`) and `manifest.provenance`.

### 3.3 Detecting Drift (`tools/verify.js`)

```bash
node bin/lensku-runtime.js verify my-chrome
# With custom CDP port and provenance hash check:
node tools/verify.js my-chrome \
  --cdp http://localhost:9222 \
  --provenance-hash 'sha256:...'
```

- **Exit code `0`**: Stored profile matches the live browser across Chrome version, timezone/offset, screen/window metrics, `jsHeapSizeLimit`, `window` own/keys lists, `Navigator.prototype` list, computed style names & length, `navigator` fields, WebGL strings & extensions, plugins list, and optional `provenance.hash`.
- **Exit code `1`**: Prints every stored vs. live difference and the re-capture command (`node tools/capture.js <name>`). Suitable as a pre-flight CI or script check.

---

## 4. Verification Suites & Troubleshooting

### Built-In Offline Verification Commands
```bash
npm test                      # test/env-smoke.js (15 checks) + test/cli-smoke.js (4 checks)
npm run verify:local          # examples/local-verify/run.js (8/8 groups with --allow-natives-syntax)
npm run verify:local:standard # examples/local-verify/run.js (7 PASS / 1 SKIP, exit 0 without natives flag)
```

### Common Troubleshooting

| Symptom | Root Cause | Fix |
|---|---|---|
| `profile "<name>" 要求 node 带这些参数... --allow-natives-syntax` | `manifest.requires.nodeFlags` declares `--allow-natives-syntax` for `document.all` `[[IsHTMLDDA]]`, but Node was started without it. | Run `node --allow-natives-syntax ...` (or remove the flag from `manifest.requires.nodeFlags` if your script does not require `document.all`). |
| `document.all` is `undefined` / Group 7 prints `SKIP` | Node started without `--allow-natives-syntax`. | Intentional graceful degradation. Pass `--allow-natives-syntax` when testing scripts that inspect `document.all`. |
| `JSON.parse` fails when running `bin/lensku-runtime.js run --proxy --json` | `vm_proxy.js` logs `get:` / `set:` lines to `stdout` before the CLI prints JSON. | Omit `--json` while diagnosing missing APIs with `--proxy`; omit `--proxy` when consuming `--json`. |
| `setTimeout` / `indexedDB.open` callbacks never run | `Timers.js` queues deferred callbacks onto a virtual clock instead of running them synchronously. | Explicitly call `lokiVm.runTimers({ maxTicks: 5000, maxVirtualMs: 10000 })` (e.g., via `after` in `runInRuntime` or `--expr`). |
| `assert.deepStrictEqual` fails on an array returned from VM even though contents look identical | Cross-realm `Array.prototype` mismatch between `node:vm` and host Node realm. | Wrap VM arrays with `Array.from(...)` or serialize via JSON before strict host comparison. |
| `CDP` fails with `连不上 http://localhost:9222` | Browser was not launched with `--remote-debugging-port=9222`, or an existing browser instance absorbed the launch without opening the port. | Start a dedicated Chromium profile with `--remote-debugging-port=9222 --user-data-dir=/tmp/chrome-cdp` and verify `curl http://127.0.0.1:9222/json/version`. |
| Script accesses a missing custom global or needs site-specific overrides | Generic runtime intentionally excludes target-specific globals. | Add a local `targets/<name>/target.json` (gitignored) and `targets/<name>/stubs/site.js`, and append any custom top-level globals to `target.json#internalGlobals` if they should stay hidden from `window` enumeration. |
