# Web IDL Parity Matrix & Proxy Tracing Guide

> **Verified Against**: `milesqi88/lensku-runtime` (`src/LokiVm/tools/` & `src/LokiVm/browser/`) · **License**: Apache-2.0

This guide documents the exact browser Web IDL / DOM / BOM / CSSOM semantics implemented in Wave 1 of Lensku Runtime, how Proxy-based missing-API tracing and runtime configuration flags work in practice, and which capabilities are explicitly out of scope.

---

## 1. Core JS & Native-Shape Primitives

Before individual Web APIs run, Lensku Runtime establishes a layer of engine-level invariants that browser scripts frequently check to distinguish a real Chromium realm from a naive Node shim.

### 1.1 `safefunction` & `lokiVm.invoke` ([`src/LokiVm/tools/vm_safefunction.js`](../src/LokiVm/tools/vm_safefunction.js))
- **Own-Property Symbol Disguise**: `lokiVm.safefunction(fn)` stores `"function <name>() { [native code] }"` on a private `Symbol` directly on `fn` and checks `Object.prototype.hasOwnProperty.call(this, sym)` inside the replaced `Function.prototype.toString`. Because lookup is strictly own-property rather than prototype-chain lookup, attaching the symbol to a prototype can never leak across all functions.
- **Self-Disguised `toString`**: The replacement `Function.prototype.toString` explicitly sets `name: "toString"` (`writable: false, enumerable: false, configurable: true`), `length: 0`, and registers its own native string (`"function toString() { [native code] }"`).
- **Tamper-Resistant Internal Invocation (`lokiVm.invoke`)**: Captures `Reflect.apply` (falling back to `Function.prototype.apply`) at bootstrap time. Internal stubs call `lokiVm.invoke(fn, thisArg, args)` instead of `fn.apply(...)`, so scripts that monkey-patch `Function.prototype.apply` or `.call` at runtime cannot hijack or break internal stub calls (such as `document.createElement` or timer callbacks).

### 1.2 Native `Error` Preservation & Stack Reshaping ([`vm_proxy.js`](../src/LokiVm/tools/vm_proxy.js), [`ErrorStack.js`](../src/LokiVm/browser/ErrorStack.js))
- **`vm_proxy.js` Error Wrapper**: Captures native `Error` inside an IIFE (avoiding leaking a lowercase global that `NativeShape.js` would turn into a non-constructor), constructs real native `Error` instances, preserves `Error.prototype`, `Error.prototype.constructor`, `new TypeError('x') instanceof Error === true`, `message`, `stack`, and V8 static members (`captureStackTrace`, `stackTraceLimit`, `isError`), while deleting any spurious `Error.prototype.stack` own property.
- **`ErrorStack.js` (`config.reshapeErrorStack`)**: Disabled by default; automatically enabled when `loader.js` loads a `profile`. Rewrites stack frames into single-line eval format (`    at eval (eval at <anonymous> (<src>:1:<col>), <anonymous>:1:<col>)`) using `lokiVm.memory.stackSource || location.href || '<anonymous>'`.

### 1.3 Alignment & Shape Passes ([`SealNames.js`](../src/LokiVm/browser/SealNames.js), [`WindowFlags.js`](../src/LokiVm/browser/WindowFlags.js), [`WindowAlign.js`](../src/LokiVm/browser/WindowAlign.js), [`FnArity.js`](../src/LokiVm/browser/FnArity.js), [`ZFinalize.js`](../src/LokiVm/browser/ZFinalize.js), [`NativeShape.js`](../src/LokiVm/browser/NativeShape.js))
- **`WindowFlags.js`**: Sets exact primitive values on `window` (`isSecureContext: true`, `crossOriginIsolated: false`, `opener: null`, `closed: false`) and removes/masks Node's leaked `SharedArrayBuffer` (which Chromium only exposes under `crossOriginIsolated === true`).
- **`SealNames.js`**: Assigns missing `fn.name` to anonymous data-property stub functions and re-applies `safefunction`. Skips accessors, `constructor`, `prototype`, `caller`, `callee`, and `arguments`.
- **`WindowAlign.js`**: Driven by `profiles/<name>/window-descriptors.json`. Synthesizes missing `window` properties with matching 6-bit descriptor signatures (`[hasValue, writable, enumerable, configurable, hasGet, hasSet]`), adjusts configurable existing descriptors, and registers any non-profile globals into `lokiVm.memory.internalGlobals` for `ZFinalize.js` to hide.
- **`FnArity.js`**: Adjusts `fn.length` on `window` functions (from `windowDescriptors[name].fnLength`) and on interface prototypes / `document` (from optional `profiles/<name>/proto-arity.json`).
- **`NativeShape.js`**: Controlled by `config.nativeShape !== false`. Replaces lowercase non-constructor stub functions that have `.prototype` with ES shorthand-method wrappers (`{ [nm](...args) { return invoke(fn, this, args); } }`) so `Object.getOwnPropertyNames(fn)` reduces to `["length", "name"]` while preserving reference identity (`window.open === Window.prototype.open`).

---

## 2. Implemented Web IDL / DOM / BOM / CSSOM Inventory

### 2.1 DOM, Document & HTML Elements
| Module(s) | Implemented Semantics & Key Invariants |
|---|---|
| `EventTarget.js` | Per-instance non-enumerable `Symbol('listeners')` table; `addEventListener`, `removeEventListener`, `dispatchEvent` (invokes both `on<type>` and registered listeners via `lokiVm.invoke`); `lokiVm.memory.fireEvent()` helper for async stubs. Target-only dispatch (no capture/bubble). |
| `Node.js`, `Element.js`, `HTMLElement.js`, `SVGGraphicsElement.js`, `Selection.js` | `appendChild` / `removeChild` return the child node and maintain `lokiVm.memory.appendedNodes`; `insertBefore`, `contains`; per-element attribute store (`setAttribute` / `getAttribute` / `hasAttribute` / `removeAttribute`); writable `Element.prototype.id` getter/setter synchronized with `getAttribute('id')` and `document.getElementById`. |
| `Document.js` | Multi-key `document.cookie` jar (`name=value` map stripping cookie attributes); real `document.body` (`HTMLBodyElement`), `document.head` (`HTMLHeadElement`), `document.documentElement` (`HTMLHtmlElement`); `createElement`, `getElementById` (returns `null` on empty string or miss; supports `lokiVm.memory.elementByIdOverrides`), `getElementsByTagName` (returns empty collection for unknown tags instead of throwing), `getElementsByName`. |
| `DocumentURL.js` | `document.URL`, `documentURI`, `baseURI`, `domain`, `referrer` (default `""`), `contentType` (`"text/html"`), `readyState` (`"complete"`), `title` (read/write), `compatMode` (`"CSS1Compat"`), `doctype` (`DocumentType` with `name: "html"`), `scripts`/`forms`/`links`/`images`/`embeds`/`plugins` (`HTMLCollection`), and `location.ancestorOrigins` (`DOMStringList`, length 0). Customizable via `lokiVm.memory.documentData`. |
| `DocumentAll.js` | Implements `document.all` `[[IsHTMLDDA]]` via `%GetUndetectable()` when Node runs with `--allow-natives-syntax` (`typeof document.all === "undefined"`, `document.all == null`, `document.all !== undefined`, `!!document.all === false`, `length >= 3`, `item()`, `namedItem()`). Defined as an accessor on `HTMLDocument.prototype` so `Object.getOwnPropertyNames(document)` stays `["location"]`. **Graceful degradation**: without `--allow-natives-syntax`, sets `lokiVm.memory.documentAllAvailable = false` and omits `document.all` instead of faking an object. |
| `ElementIdentity.js` | `WeakMap`-backed `Element.prototype.tagName`, `Node.prototype.nodeName` (`"#document"` for `document`), and `Node.prototype.nodeType` (`1` for elements), wrapping element factories via `lokiVm.invoke`. |
| `NodeTree.js`, `InitialDom.js` | `InitialDom.js` builds initial `<meta>`/`<script>` elements from `config.initialDom` (or `target.memory.initialDom`) into `lokiVm.memory.domTree.{head, body}` and provides a live `HTMLCollection` for `getElementsByTagName`. `NodeTree.js` provides `parentElement`, `ownerDocument`, `previousSibling`, `nextSibling`, `firstChild`, `lastChild`, `previousElementSibling`, `nextElementSibling`, `firstElementChild`, `lastElementChild`, `children`, and `Element.prototype.remove()`. |
| `XPath.js` | `XPathResult` (all 10 standard numeric constants on both constructor and prototype, `iterateNext()`, `snapshotItem()`), `document.evaluate()` (supports `//tag`, `//*`, `/html`, `.//tag`, `//tag[@attr='v']`, `count(...)`; returns empty result safely on unsupported expressions), and `document.querySelectorAll()` (tag, `#id`, `.class`, `[attr]`, comma-separated selectors). |
| `HTMLElements/*` (16 files) & `Image.js` | `DOMTokenList`, `HTMLCollection`, `div`, `span`, `meta` (`content` prototype accessor, defaults to `""`), `script`, `body`, `head`, `link`, `form`, `base`, `media`, `Image`, plus three high-parity elements: **1) `HTMLIFrameElement`**: `contentWindow` is `null` before `appendChild`, `[object Window]` with native `Window` constructor `toString` while attached, and `null` again after `removeChild`; **2) `HTMLAnchorElement`**: dynamic `baseURI` from `document.baseURI`/`location.href`, prototype URL parsing (`href`, `origin`, `protocol`, `host`, `hostname`, `port`, `pathname`, `search`, `hash`, `username`, `password`, `toString()`, `outerHTML`); **3) `HTMLCanvasElement` + `Canvas2DComplete.js`**: default `300×150`, ~40 2D methods & 22 properties (including `measureText`, `getTransform`, `getImageData`, gradients), data-driven `toDataURL` (`canvasData.bySize` → `canvasData.toDataURL` → minimal 1×1 neutral PNG), data-driven WebGL1 `getExtension`/`getSupportedExtensions`/`getParameter` (`webglParams` → `webglData` → neutral `'WebKit'`/`'WebKit WebGL'`), and `transferControlToOffscreen()`. |

### 2.2 CSSOM
| Module(s) | Implemented Semantics & Key Invariants |
|---|---|
| `CSSStyleDeclaration.js`, `Window.js` | `window.getComputedStyle()` returns a `Proxy`-wrapped `CSSStyleDeclaration` whose camelCase properties are own properties (`computedStyleNames` / `computedStyle`), numeric indices map to kebab-case names (`computedStyleOrder`), and kebab-case names satisfy `'align-content' in cs === true` and `cs.getPropertyValue('align-content')` via Proxy `has`/`get` traps **without** appearing in `Object.getOwnPropertyNames(cs)`. Also provides `window.matchMedia()`. |

### 2.3 BOM & Browser Identity
| Module(s) | Implemented Semantics & Key Invariants |
|---|---|
| `Window.js`, `WindowProperties.js` | `window.chrome` object with `loadTimes`, `csi`, `app`; `windowMetrics` (`innerWidth`/`outerHeight`/`devicePixelRatio`/etc.); lazy `window.origin` derived from `location.origin`; `atob`/`btoa`; masks `window.Buffer = undefined`. |
| `Navigator.js`, `NetworkInformation.js`, `Plugin.js`, `PluginArray.js`, `MimeType.js`, `MimeTypeArray.js` | `Object.getOwnPropertyNames(navigator).length === 0` (all properties are prototype getters with `name = "get <prop>"`, `safefunction`, and `Illegal invocation` checks); `navigator.languages` rebuilt inside the VM realm and `Object.freeze`d; `doNotTrack === null`; `javaEnabled() === false`; `sendBeacon() === true`; `vibrate() === false`; `getGamepads()`; `getBattery()` returns `Promise.resolve(BatteryManager)` (configurable via `batteryData`); `plugins` and `mimeTypes` expose nullable `item()`/`namedItem()` returning `null` on out-of-bounds indices. |
| `Location.js`, `History.js`, `Screen.js`, `ScreenOrientation.js` | `Location` initialized from `locationData` (default `about:blank`) and records programmatic navigations in `window.__navigations`. `History` exposes prototype accessors (`length`, `state`, `scrollRestoration`) with `Illegal invocation` guards and `pushState`/`replaceState`/`back`/`forward`/`go`. `Screen` initialized from `screenData`. |
| `Storage.js` | `localStorage` and `sessionStorage` start **empty (`length === 0`)** by default; `getItem`/`key` return `null` on miss; `setItem` coerces values to strings; optional hydration via `lokiVm.memory.localStorageData` / `sessionStorageData`. |
| `Performance.js`, `PerformanceTiming.js`, `PerformanceEntry.js` | `performance.now()`, `timeOrigin`, `timing`, `getEntriesByName()`. `performance.memory` is a `Performance.prototype` getter returning `[object MemoryInfo]` (0 own properties) **only** when `lokiVm.memory.performanceMemory` is provided by a profile; returns `undefined` otherwise. |

### 2.4 Async, Storage, Workers, Crypto & Secure Context APIs
| Module(s) | Implemented Semantics & Key Invariants |
|---|---|
| `Timers.js` | Virtual-clock queue implementing `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval`, `requestAnimationFrame` (16ms), `cancelAnimationFrame`, `requestIdleCallback` (50ms), `cancelIdleCallback`, and `queueMicrotask` (0ms). Callbacks are queued rather than executed synchronously to prevent infinite re-scheduling loops; callers drain explicitly via `lokiVm.runTimers({ maxTicks: 5000, maxVirtualMs: 10000 })` (invoked through `lokiVm.invoke`). |
| `IDBFactory.js` | In-memory IndexedDB (`open`, `deleteDatabase`, `databases`, `IDBDatabase`, `IDBTransaction`, `IDBObjectStore`, `IDBIndex`, `IDBRequest`, `IDBOpenDBRequest`, `IDBCursor`, `IDBKeyRange`, `DOMStringList`). Schedules `onupgradeneeded`/`onsuccess` callbacks onto `Timers.js` after `config.idbDelay` (default `2`ms). |
| `URL.js` | RFC 3986 parser and relative URL resolver (including `.` / `..` dot-segment normalization, IPv6 host handling, default port normalization for `http`/`https`/`ws`/`wss`/`ftp`). |
| `Worker.js` | `Blob`, `URL.createObjectURL`, `Worker`, `WorkerGlobalScope`, `WorkerNavigator`, `NavigatorUAData`, `OffscreenCanvas`, `OffscreenCanvasRenderingContext2D`. Executes Blob Worker scripts **synchronously in the same realm** using profile navigator data. |
| `Crypto.js` | `Crypto` (`getRandomValues`, `randomUUID` backed by `Math.random` for deterministic parity under frozen clocks/RNG) + `SubtleCrypto` constructor/tag stub. |
| `XMLHttpRequest.js` | Records opened URLs in `window.xhrResult` plus per-instance `__method__`, `__url__`, `__headers__`, `__body__`. Performs no real network I/O. |
| `MutationObserver.js` | Validates `new` and callback function; `observe` checks arity; `disconnect()` and `takeRecords()` (`[]`) act as static-DOM no-ops. |
| `OfflineAudioContext.js` | Neutral `OfflineAudioContext`, `OscillatorNode`, `DynamicsCompressorNode`, `AudioBuffer`, `OfflineAudioCompletionEvent`. `startRendering()` returns `Promise.resolve(audioBuffer)`; `getChannelData()` returns a zero-filled `Float32Array` (length `audioChannelLength || 4500`, or copy of `audioChannelData`). |
| `SecureContextAPIs.js` | `window.caches` (`CacheStorage`), `navigator.serviceWorker` (`ServiceWorkerContainer`), `navigator.mediaDevices` (`MediaDevices`), `navigator.storage` (`StorageManager`), `navigator.permissions` (`Permissions`), `ServiceWorker`, `ServiceWorkerRegistration`, `NavigationPreloadManager`, `IdleDetector` — all attached as prototype getters on `Navigator.prototype` to keep `navigator` own properties at `0`. |

---

## 3. Proxy Tracing & Runtime Configuration Flags

Runtime behavior is controlled through `config` passed to `runInRuntime({ config })` / `createRuntimeCode(config)` (written to `lokiVm.memory.config.*`):

| Flag | Default | CLI Flag | Actual Code Behavior |
|---|---|---|---|
| `proxy` | `false` | `--proxy` | When `true`, `lokiVm.proxy(obj)` in [`vm_proxy.js`](../src/LokiVm/tools/vm_proxy.js) wraps core host objects (`window`, `document`, `navigator`, `location`, `history`, `screen`, `localStorage`, `sessionStorage`, `performance`, `crypto`, `XMLHttpRequest`, `EventTarget`, `Error`, and element factory outputs) in an ES `Proxy` that logs every `get` (`get: target \|\| prop \|\| value`) and `set` (`set: target \|\| prop \|\| value`) via `console.log`. Primary mechanism for discovering missing APIs (`undefined` reads). |
| `print` | `false` | `--print` | Passed into `lokiVm.memory.config.print`. **Current Wave 1 status**: [`vm_print.js`](../src/LokiVm/tools/vm_print.js) methods (`lokiVm.print.log` / `getall`) are currently empty placeholders; enabling `--print` alone emits no extra logs—use `--proxy` to trace property accesses. |
| `hasOwnPropertyDebug` | `true` | *(API only)* | **Current Wave 1 status**: The `Object.prototype.hasOwnProperty` interception block in `vm_proxy.js` is commented out, so this flag is currently a reserved no-op. |
| `hideInternals` | `true` | *(API only)* | Controls whether `ZFinalize.js` hides internal runtime symbols and non-profile globals from `window` enumeration (`Object.getOwnPropertyNames`, `Object.keys`, `for...in`). Set `false` only when debugging internal `lokiVm` state. |
| `nativeShape` | enabled (`!== false`) | *(API only)* | Controls whether `NativeShape.js` replaces lowercase non-constructor functions with shorthand-method wrappers to strip `.prototype`/`.arguments`/`.caller`. |
| `reshapeErrorStack` | `false` (auto `true` with `profile`) | *(API only)* | Controls whether `ErrorStack.js` rewrites `Error().stack` to single-line eval frames. |
| `idbDelay` | `2` | *(API only)* | Virtual timer delay (in ms) before `IDBFactory.js` dispatches `onupgradeneeded`/`onsuccess` events. |

### Practical Tip: Combining `--proxy` and `--json` in the CLI

Because `vm_proxy.js` writes trace lines to `stdout` via `console.log`, passing **both** `--proxy` and `--json` to `node bin/lensku-runtime.js run` mixes human trace lines ahead of the JSON payload (breaking `JSON.parse`). Recommended workflow:

1. **Discover missing APIs** without `--json`:
   ```bash
   node bin/lensku-runtime.js run script.js --proxy
   ```
2. **Add missing stubs or data** under `targets/<name>/stubs/` or `profiles/<name>/`.
3. **Verify clean structured output** without `--proxy`:
   ```bash
   node bin/lensku-runtime.js run script.js --pick __out__ --json
   ```

---

## 4. Explicit Wave 1 Non-Goals & Known Boundaries

To keep Wave 1 lean, fast, zero-dependency, and honest about what it emulates:

1. **No Layout, Rendering, or Pixel Rasterization**: Geometric metrics (`offsetWidth`, `clientHeight`) are static defaults, CSS cascade/layout is not computed, and Canvas 2D/WebGL drawing calls are no-op stubs whose output comes from injected `canvasData` / `webglParams` (or a minimal 1×1 neutral PNG).
2. **No Real Network Transport**: `XMLHttpRequest` only captures request metadata (`window.xhrResult`); there is no real `fetch`, WebSocket, or EventSource network client inside the VM.
3. **Same-Realm Synchronous Workers & Manual Timer Draining**: `Worker.js` evaluates Blob workers synchronously in the main VM realm (not an isolated OS thread/realm), and `Timers.js` requires explicit `lokiVm.runTimers()` invocation to flush deferred callbacks (including IndexedDB callbacks).
4. **Incomplete Dynamic DOM Tree & Legacy Element Own Properties**: `NodeTree.js` tracks nodes registered in `InitialDom` (`head`/`body` direct children); dynamically appended subtrees via `appendChild` do not yet update full `parentNode`/`children` chains across all elements, and several legacy element factories (`a`, `body`, `div`, `span`, `canvas`) still assign instance own properties instead of pure prototype accessors.
5. **No Event Propagation Phases**: `EventTarget.dispatchEvent` dispatches on the target instance only (no capture or bubbling phase).
6. **Unimplemented Observer & Crypto Subsets**: `ResizeObserver`, `IntersectionObserver`, `PerformanceObserver`, and `ReportingObserver` only receive placeholder constructors from `WindowAlign` when listed in a profile; `SubtleCrypto` is a tag-only stub without `digest`/`encrypt`/`sign` implementations.
7. **No Built-In HTTP Execution Server & Not a Security Sandbox**: Wave 1 ships strictly as a local Node.js library and CLI. `node:vm` is not a security boundary for untrusted code (see [`SECURITY.md`](../SECURITY.md)).
