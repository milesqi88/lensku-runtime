# Web IDL 仿真能力矩阵与 Proxy 缺口追踪全鉴

> **代码核对基线**：`milesqi88/lensku-runtime`（`src/LokiVm/tools/` 与 `src/LokiVm/browser/`） · **开源协议**：Apache-2.0

本文逐项核对 Lensku Runtime Wave 1 公开仓库中实际实现的浏览器 Web IDL / DOM / BOM / CSSOM 语义、Proxy 缺口追踪与配置开关的真实行为，并明确列出当前版本的未实现边界。

---

## 1. 核心 JS 原语与原生形态伪装

在各类 Web API 桩运行之前，框架先建立一层引擎级不变量，用于对齐真实 Chromium realm 的函数形态、异常行为与全局属性形状。

### 1.1 `safefunction` 与 `lokiVm.invoke`（[`src/LokiVm/tools/vm_safefunction.js`](../src/LokiVm/tools/vm_safefunction.js)）
- **Own-Property Symbol 伪装**：`lokiVm.safefunction(fn)` 把 `"function <name>() { [native code] }"` 挂在函数自身的私有 `Symbol` 上；重写后的 `Function.prototype.toString` 严格用 `Object.prototype.hasOwnProperty.call(this, sym)` 检查，绝不沿原型链查找，杜绝某个原型被挂上符号后污染所有原生函数。
- **`toString` 自伪装**：替换后的 `Function.prototype.toString` 显式定义 `name: "toString"`、`length: 0`，并为自身写入 `"function toString() { [native code] }"`。
- **抗改写内部调用 `lokiVm.invoke`**：加载时截存 `Reflect.apply`（兜底 `Function.prototype.apply`）。内部桩统一经 `lokiVm.invoke(fn, thisArg, args)` 调用，避免目标脚本运行期改写 `Function.prototype.apply` / `.call` 导致内部工厂或回调静默返回 `undefined`。

### 1.2 原生 `Error` 保留与栈整形（[`vm_proxy.js`](../src/LokiVm/tools/vm_proxy.js)、[`ErrorStack.js`](../src/LokiVm/browser/ErrorStack.js)）
- **`vm_proxy.js` 的 `Error` 包装器**：在 IIFE 内截存原生 `Error`（避免在 `window` 上留下顶层小写变量而被 `NativeShape.js` 改成非构造器），保持原生 `Error` 实例创建、`Error.prototype`、`constructor`、`new TypeError('x') instanceof Error === true`、`message`、`stack` 与 V8 静态成员（`captureStackTrace`、`stackTraceLimit`、`isError`），同时删除多余的 `Error.prototype.stack` 自有属性。
- **`ErrorStack.js`（`config.reshapeErrorStack`）**：默认关闭，由 `loader.js` 在加载 `profile` 时自动开启；将多行 VM 栈帧整形成单行 eval 形态（`    at eval (eval at <anonymous> (<src>:1:<col>), <anonymous>:1:<col>)`），来源取 `lokiVm.memory.stackSource || location.href || '<anonymous>'`。

### 1.3 收口与形状对齐模块（[`SealNames.js`](../src/LokiVm/browser/SealNames.js)、[`WindowFlags.js`](../src/LokiVm/browser/WindowFlags.js)、[`WindowAlign.js`](../src/LokiVm/browser/WindowAlign.js)、[`FnArity.js`](../src/LokiVm/browser/FnArity.js)、[`ZFinalize.js`](../src/LokiVm/browser/ZFinalize.js)、[`NativeShape.js`](../src/LokiVm/browser/NativeShape.js)）
- **`WindowFlags.js`**：精确定义 `isSecureContext: true`、`crossOriginIsolated: false`、`opener: null`、`closed: false`，并删除/屏蔽 Node 泄漏进来的 `SharedArrayBuffer`（Chromium 仅在跨源隔离页面暴露）。
- **`SealNames.js`**：扫描 `window` 构造器/原型与核心实例的数据属性，为匿名函数桩补全 `fn.name` 并重新 `safefunction`；跳过 accessor 以及 `constructor`/`prototype`/`caller`/`callee`/`arguments`。
- **`WindowAlign.js`**：读取 `profiles/<name>/window-descriptors.json`，补齐缺失全局并按 6 位描述符签名（`[hasValue, writable, enumerable, configurable, hasGet, hasSet]`）校准可配置属性，同时将 profile 名单之外的全局登记进 `lokiVm.memory.internalGlobals` 交由 `ZFinalize.js` 隐藏。
- **`FnArity.js`**：按 `windowDescriptors[name].fnLength` 与可选 `profiles/<name>/proto-arity.json` 修正全局与原型方法的 `fn.length`。
- **`NativeShape.js`**：受 `config.nativeShape !== false` 控制，将带 `.prototype` 的小写非构造器函数替换为 ES 简写方法包装器，使 `Object.getOwnPropertyNames(fn)` 收敛为 `["length", "name"]`，并通过映射表保持函数引用恒等（如 `window.open === Window.prototype.open`）。

---

## 2. 已实现的 Web IDL / DOM / BOM / CSSOM 能力清单

### 2.1 DOM、Document 与 HTML 元素
| 模块 | 真实实现与关键不变量 |
|---|---|
| `EventTarget.js` | 每个目标对象独享不可枚举 `Symbol('listeners')` 监听表；实现 `addEventListener`/`removeEventListener`/`dispatchEvent`（同时触发 `on<type>` 与注册回调，走 `lokiVm.invoke`）；提供内部 `lokiVm.memory.fireEvent()`。仅目标自身派发，不做捕获/冒泡。 |
| `Node.js`、`Element.js`、`HTMLElement.js`、`SVGGraphicsElement.js`、`Selection.js` | `appendChild` / `removeChild` 返回子节点并维护 `lokiVm.memory.appendedNodes`；支持 `insertBefore`、`contains`；元素属性表（`setAttribute`/`getAttribute`/`hasAttribute`/`removeAttribute`）；`Element.prototype.id` 可写反射存取器并与 `getAttribute('id')`、`document.getElementById` 同源。 |
| `Document.js` | 多键 `document.cookie` jar（自动过滤 `path`/`expires` 等属性）；真实的 `document.body`、`document.head`、`document.documentElement`；`createElement`、`getElementById`（空串或未命中返回 `null`，支持 `lokiVm.memory.elementByIdOverrides`）、`getElementsByTagName`（未知标签返回空集合不抛错）、`getElementsByName`。 |
| `DocumentURL.js` | `document.URL`、`documentURI`、`baseURI`、`domain`、`referrer`（默认 `""`）、`contentType`（`"text/html"`）、`readyState`（`"complete"`）、`title`（可读写）、`compatMode`（`"CSS1Compat"`）、`doctype`（`DocumentType`，`name: "html"`）、`scripts`/`forms`/`links`/`images`/`embeds`/`plugins`（`HTMLCollection`）及 `location.ancestorOrigins`（长度 0 的 `DOMStringList`）；可通过 `lokiVm.memory.documentData` 覆盖。 |
| `DocumentAll.js` | 带 `--allow-natives-syntax` 时通过 `%GetUndetectable()` 实现 `document.all` 的 `[[IsHTMLDDA]]` 语义（`typeof === "undefined"`、`== null`、`!== undefined`、`!!document.all === false`、`length >= 3`、`item()`、`namedItem()`），定义在 `HTMLDocument.prototype` 上使 `document` 自有属性保持 `["location"]`。**标准模式平稳降级**：无该参数时设 `documentAllAvailable = false` 且不硬造假对象。 |
| `ElementIdentity.js` | 基于 `WeakMap` 在原型上实现 `Element.prototype.tagName`、`Node.prototype.nodeName`（`document` 为 `"#document"`）与 `Node.prototype.nodeType`，包装所有元素工厂（走 `lokiVm.invoke`）。 |
| `NodeTree.js`、`InitialDom.js` | `InitialDom.js` 按 `config.initialDom`（或 `target.memory.initialDom`）构建初始 `<meta>`/`<script>` 节点并写入 `lokiVm.memory.domTree.{head, body}`，为 `getElementsByTagName` 提供活 `HTMLCollection`；`NodeTree.js` 提供 `parentElement`、`ownerDocument`、兄弟节点、`firstChild`/`lastChild`/`children` 及 `Element.prototype.remove()`。 |
| `XPath.js` | `XPathResult`（构造器与原型均挂齐 10 个标准常量，支持 `iterateNext()`/`snapshotItem()`）；`document.evaluate()`（支持 `//tag`、`//*`、`/html`、`.//tag`、`//tag[@attr='v']`、`count(...)`，不支持表达式安全返回空结果）；`document.querySelectorAll()`（标签、`#id`、`.class`、`[attr]`、逗号并列）。 |
| `HTMLElements/*`（16 文件）与 `Image.js` | 涵盖 `DOMTokenList`、`HTMLCollection`、`div`、`span`、`meta`（原型 `content` 存取器，默认 `""`）、`script`、`body`、`head`、`link`、`form`、`base`、`media`、`Image`，以及 3 个重点对齐元素：**1) `HTMLIFrameElement`**：插入文档前 `contentWindow === null`，`appendChild` 后为 `[object Window]` 且 `constructor` 原生 `toString` 一致，`removeChild` 后恢复 `null`；**2) `HTMLAnchorElement`**：动态从 `document.baseURI`/`location.href` 派生 `baseURI`，原型实现完整 URL 分量解析与 `toString()`/`outerHTML`；**3) `HTMLCanvasElement` + `Canvas2DComplete.js`**：默认 `300×150`，补齐约 40 个 2D 方法与 22 个属性（含 `measureText`/`getTransform`/`getImageData`/渐变），数据驱动 `toDataURL`（`canvasData.bySize` → `canvasData.toDataURL` → 最小 1×1 中性 PNG）与 WebGL1 `getExtension`/`getSupportedExtensions`/`getParameter`（`webglParams` → `webglData` → 中性 `'WebKit'`/`'WebKit WebGL'`），并提供 `transferControlToOffscreen()`。 |

### 2.2 CSSOM
| 模块 | 真实实现与关键不变量 |
|---|---|
| `CSSStyleDeclaration.js`、`Window.js` | `window.getComputedStyle()` 返回 `Proxy` 包装的 `CSSStyleDeclaration`：驼峰属性为实例自有属性（`computedStyleNames`/`computedStyle`），数字索引对应短横线顺序（`computedStyleOrder`），短横线形态通过 Proxy `has`/`get` 满足 `'align-content' in cs === true` 与 `getPropertyValue('align-content')`，同时**不进入** `Object.getOwnPropertyNames(cs)`。另提供 `window.matchMedia()`。 |

### 2.3 BOM 与浏览器身份
| 模块 | 真实实现与关键不变量 |
|---|---|
| `Window.js`、`WindowProperties.js` | `window.chrome` 为 `{loadTimes, csi, app}` 对象；`windowMetrics`（宽高与 `devicePixelRatio`）；`window.origin` 由 `location.origin` 惰性推导；`atob`/`btoa`；显式将 `window.Buffer = undefined`。 |
| `Navigator.js`、`NetworkInformation.js`、`Plugin*`、`MimeType*` | `navigator` **自有属性数为 0**（全部字段为原型 `get <prop>` 访问器并带 `Illegal invocation` 守卫）；`navigator.languages` 在 VM 同 realm 重建并 `Object.freeze`；`doNotTrack === null`；`javaEnabled() === false`、`sendBeacon() === true`、`vibrate() === false`、`getGamepads()`、`getBattery()` 返回 `Promise<BatteryManager>`（可由 `batteryData` 覆盖）；`PluginArray`/`MimeTypeArray` 越界 `item()`/`namedItem()` 返回 `null`。 |
| `Location.js`、`History.js`、`Screen.js`、`ScreenOrientation.js` | `Location` 由 `locationData` 初始化（默认 `about:blank`），脚本发起的跳转记录在 `window.__navigations`；`History` 原型访问器带 `Illegal invocation` 守卫，支持 `pushState`/`replaceState`/`back`/`forward`/`go`；`Screen` 由 `screenData` 初始化。 |
| `Storage.js` | `localStorage` 与 `sessionStorage` 默认均为空（`length === 0`），`getItem`/`key` 缺省返回 `null`，`setItem` 转字符串，支持 `lokiVm.memory.localStorageData` / `sessionStorageData` 注入。 |
| `Performance.js`、`PerformanceTiming.js`、`PerformanceEntry.js` | `performance.now()`、`timeOrigin`、`timing`、`getEntriesByName()`；`performance.memory` 仅在 profile 提供了 `performanceMemory` 时返回零自有属性的 `[object MemoryInfo]`，否则返回 `undefined`。 |

### 2.4 异步队列、存储、Worker、Crypto 与安全上下文
| 模块 | 真实实现与关键不变量 |
|---|---|
| `Timers.js` | 虚拟时钟定时器队列：`setTimeout`、`setInterval`、`clearTimeout`、`clearInterval`、`requestAnimationFrame`（16ms）、`cancelAnimationFrame`、`requestIdleCallback`（50ms）、`cancelIdleCallback`、`queueMicrotask`（0ms）。默认仅登记不自动执行，由调用方显式调用 `lokiVm.runTimers({ maxTicks: 5000, maxVirtualMs: 10000 })` 排空（防自重排死循环，内部走 `lokiVm.invoke`）。 |
| `IDBFactory.js` | 内存版 IndexedDB（`open`/`deleteDatabase`/`databases` 及 `IDBDatabase`/`IDBTransaction`/`IDBObjectStore`/`IDBIndex`/`IDBRequest`/`IDBOpenDBRequest`/`IDBCursor`/`IDBKeyRange`/`DOMStringList`），通过 `Timers.js` 经 `config.idbDelay`（默认 2ms）异步投递事件。 |
| `URL.js` | RFC 3986 解析与相对路径归一化（含 `.`/`..` 处理、IPv6 主机、常见协议默认端口归一化）。 |
| `Worker.js` | `Blob`、`URL.createObjectURL`、`Worker`、`WorkerGlobalScope`、`WorkerNavigator`、`NavigatorUAData`、`OffscreenCanvas`、`OffscreenCanvasRenderingContext2D`。Blob Worker 在同 realm 内同步执行。 |
| `Crypto.js` | `Crypto`（`getRandomValues` 与 `randomUUID` 基于 `Math.random`，便于确定性对拍）+ `SubtleCrypto` 构造器/标签占位。 |
| `XMLHttpRequest.js` | 将调用过的 URL 依次记录到 `window.xhrResult` 并保存 `__method__`/`__url__`/`__headers__`/`__body__`，不发真实网络请求。 |
| `MutationObserver.js` | 校验 `new` 与回调参数；`observe` 校验必选参数；`disconnect()` 与 `takeRecords()`（恒返回 `[]`）适配静态 DOM。 |
| `OfflineAudioContext.js` | 中性 `OfflineAudioContext`、`OscillatorNode`、`DynamicsCompressorNode`、`AudioBuffer`、`OfflineAudioCompletionEvent`；`startRendering()` 返回 `Promise.resolve(audioBuffer)`，`getChannelData()` 返回零填充 `Float32Array`（长度 `audioChannelLength || 4500`，或从 `audioChannelData` 拷贝）。 |
| `SecureContextAPIs.js` | `window.caches`（`CacheStorage`）、`navigator.serviceWorker`（`ServiceWorkerContainer`）、`navigator.mediaDevices`（`MediaDevices`）、`navigator.storage`（`StorageManager`）、`navigator.permissions`（`Permissions`）及 `ServiceWorker`/`ServiceWorkerRegistration`/`NavigationPreloadManager`/`IdleDetector`，全部以原型 getter 挂在 `Navigator.prototype` 上以维持 `navigator` 零自有属性。 |

---

## 3. Proxy 缺口追踪与配置开关详解

通过 `runInRuntime({ config })` 或 `createRuntimeCode(config)` 写入 `lokiVm.memory.config.*`：

| 开关 | 默认值 | CLI 参数 | 源码真实行为说明 |
|---|---|---|---|
| `proxy` | `false` | `--proxy` | 开启后，[`vm_proxy.js`](../src/LokiVm/tools/vm_proxy.js) 的 `lokiVm.proxy(obj)` 为核心宿主对象（`window`、`document`、`navigator`、`location`、`history`、`screen`、`localStorage`、`sessionStorage`、`performance`、`crypto`、`XMLHttpRequest`、`EventTarget`、`Error` 及各元素工厂返回值）包上 ES `Proxy`，用 `console.log` 打印每次 `get`（`get: target \|\| prop \|\| value`）与 `set`（`set: target \|\| prop \|\| value`），直接暴露返回 `undefined` 的缺失接口。 |
| `print` | `false` | `--print` | 写入 `lokiVm.memory.config.print`。**Wave 1 真实状态**：[`vm_print.js`](../src/LokiVm/tools/vm_print.js) 中的 `lokiVm.print.log` / `getall` 当前为空实现占位；单独开 `--print` 不会输出追踪日志，属性追踪以 `--proxy` 为准。 |
| `hasOwnPropertyDebug` | `true` | *（仅 API）* | **Wave 1 真实状态**：`vm_proxy.js` 中拦截 `Object.prototype.hasOwnProperty` 的代码块目前处于注释关闭状态，该开关暂为预留位。 |
| `hideInternals` | `true` | *（仅 API）* | 控制 `ZFinalize.js` 是否隐藏内部符号与非 profile 全局。仅在排查框架内部状态时设为 `false`。 |
| `nativeShape` | 开启（`!== false`） | *（仅 API）* | 控制 `NativeShape.js` 是否把小写非构造器函数重整为简写方法包装器。 |
| `reshapeErrorStack` | `false`（加载 `profile` 时自动 `true`） | *（仅 API）* | 控制 `ErrorStack.js` 是否将 `Error().stack` 整形成单行 eval 栈帧。 |
| `idbDelay` | `2` | *（仅 API）* | 控制 `IDBFactory.js` 通过 `Timers.js` 投递回调的虚拟延迟（毫秒）。 |

### 实战提醒：CLI 中不要同时叠加 `--proxy` 与 `--json`

`vm_proxy.js` 直接通过 `console.log` 向 `stdout` 输出追踪行；若在 CLI 中同时传入 `--proxy --json`，追踪文本会混在 JSON 之前导致 `JSON.parse` 失败。建议标准排查顺序：

1. 先用 `node bin/lensku-runtime.js run script.js --proxy`（不带 `--json`）定位缺失属性与写入轨迹；
2. 在 `targets/<name>/stubs/` 补齐或调整 `profile` 数据；
3. 去掉 `--proxy`，再用 `node bin/lensku-runtime.js run script.js --pick __out__ --json` 获取干净的结构化 JSON 验收结果。

---

## 4. Wave 1 公开版明确未实现 / 非目标边界

为了保持 Wave 1 轻量、零依赖且如实反映能力边界，以下领域当前**不在实现范围内**：

1. **无真实布局引擎与光栅化渲染**：几何宽高为静态默认值，不计算 CSS 级联布局；Canvas 2D/WebGL 绘制为空操作，像素结果来自注入的 `canvasData`/`webglParams`（缺省为 1×1 中性 PNG）。
2. **无真实网络传输**：`XMLHttpRequest` 仅记录调用轨迹（`window.xhrResult`），VM 内不发起真实 HTTP/WebSocket/SSE 网络连接。
3. **非独立线程 Worker 与手动排空定时器**：`Worker.js` 在主 VM 同 realm 内同步执行 Blob 脚本；`Timers.js` 虚拟队列需显式调用 `lokiVm.runTimers()` 才会触发回调（包括 IndexedDB 事件）。
4. **动态 DOM 树与旧元素工厂自有属性尚未完全收敛**：`NodeTree.js` 主要维护 `InitialDom` 的 `head`/`body` 直接子节点，动态 `appendChild` 尚未全面同步任意深度的 `parentNode`/`children`；部分旧元素工厂（如 `a`/`body`/`div`/`span`/`canvas`）仍有实例自有属性。
5. **无 DOM 事件捕获/冒泡传播**：`EventTarget.dispatchEvent` 仅在目标对象自身触发监听。
6. **未完整实现的 Observer 与 SubtleCrypto**：`ResizeObserver`/`IntersectionObserver`/`PerformanceObserver`/`ReportingObserver` 仅在 profile 含对应条目时由 `WindowAlign` 补空构造器；`SubtleCrypto` 仅保留类型标签占位，未实现加密/摘要算法。
7. **不含内置 HTTP 服务，且 `node:vm` 非安全沙箱**：Wave 1 仅为本地库与 CLI；严禁直接执行不可信恶意代码（详见 [`SECURITY.md`](../SECURITY.md)）。
