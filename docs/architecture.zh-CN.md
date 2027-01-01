# Lensku Runtime 架构与设计原理

> **目标仓库**：`milesqi88/lensku-runtime`（`Apache License 2.0`） · **运行环境**：Node.js `>= 21` · **第三方 npm 依赖**：`0`

Lensku Runtime 是一个面向实用场景、零第三方 npm 依赖的 Node.js 浏览器环境仿真与本地脚本行为对比运行时。它脱胎于多年一线数据采集与脚本分析工程实践，并以 Apache-2.0 协议开源，希望让沉淀下来的高保真浏览器环境仿真能力走出个人硬盘，供更多开发者、研究人员与 AI Coding Agent 直接复用、分析和扩展，而不必每次本地调试都背上沉重的完整浏览器或庞大的依赖树。

---

## 1. 工程哲学：实用主义优先于“照抄规范”

在真实工程中，浏览器环境仿真绝大多数问题**不会直接抛出明显的 `ReferenceError`**，而是以**静默分叉**的形式悄然出错：

- 从宿主 JSON 快照直接塞进 VM 的 `navigator.languages`，能过 `toString` 和 `constructor.name` 检查，却在 `Object.getPrototypeOf(langs) === Array.prototype` 处悄然翻车；
- 用匿名函数写法 `proto.foo = function(){}` 实现的桩，`Function.prototype.toString.call(fn)` 会吐出 `"function () { [native code] }"` 而非 `"function foo() { [native code] }"`；
- 普通 `function` 声明的桩方法会带上 `.prototype`、`.arguments`、`.caller` 自有属性，而真实浏览器方法只有 `["length", "name"]`；
- 在某块显示器上抓好的画像，换屏、改系统缩放或升级浏览器后发生漂移（`screen.width`、`devicePixelRatio`、`jsHeapSizeLimit`、`window` 自有属性个数），代码不报错却输出偏差结果。

Lensku Runtime 的整体架构围绕四条实测驱动的原则展开：

1. **数据驱动，不靠手推**：所有与浏览器构建、本机硬件、操作系统强相关的环境事实（window 属性名单与描述符签名、CSS 计算样式清单、`performance.memory`、WebGL、plugins）一律通过 CDP 从真实浏览器采集，拒绝照着文档凭空拼凑。
2. **宁缺毋假**：未提供宿主数据时不造一眼假的空壳——例如没有喂 `perf-memory.json` 时 `performance.memory` 返回 `undefined`，未启用 `--allow-natives-syntax` 时不硬造 `typeof === "object"` 的假 `document.all`。
3. **只读无插桩观测**：CDP 探针（`tools/fingerprint-probe.js`）严格只读，不在活浏览器里覆盖宿主对象或给 DOM 实例套 `Proxy`，避免触发 Web IDL brand check 污染基准事实。
4. **零第三方 npm 依赖**：核心引擎、CLI 与 CDP 客户端全部基于 Node.js `>= 21` 原生能力（`node:vm`、`fs`、`path`、`child_process`、内建 `fetch` 与 `WebSocket`），克隆即可在 2 秒内跑通全套测试与本地验收。

### 为什么选 `node:vm` 而不是 `jsdom` / `happy-dom`？

`jsdom` 与 `happy-dom` 面向前端 DOM 单元测试与 HTML 渲染，依赖重、启动慢，且缺少 V8/Blink 级可观测细节（如 `window.chrome`、Chrome 私有 `performance.memory`、Blink 短横线 `CSSStyleDeclaration` 具名属性、6 位 `window` 描述符签名、`document.all` 的 `[[IsHTMLDDA]]` 语义），也难以把 `window` 自有属性计数对齐到真实浏览器级别。

Lensku Runtime 主动舍弃了真实排版布局与像素栅格化，换取：
- 纯 `node:vm` 毫秒级启动、零 `npm install`；
- 对 `window` 自有/可枚举计数、属性描述符签名、函数 `length`、原生方法形状与 `Function.prototype.toString` 的精确掌控；
- 浏览器环境事实（`profile`）与单次运行上下文（`target`）的清晰解耦。

---

## 2. `profile × target` 正交双轴解耦架构

把浏览器环境特征与目标 URL、cookie、站点补桩揉在一个目录里，很快就会引发维护灾难：同机测试第二个目标要复制整份环境数据，显示器缩放或浏览器版本一变，所有副本都会悄悄过期且不报错。

Lensku Runtime 在 [`src/LokiVm/loader.js`](../src/LokiVm/loader.js) 中把数据切分为**两条互相正交的轴**：

```text
profiles/<profile>/                targets/<target>/
  manifest.json                      target.json（缺省回退 target.example.json）
  navigator.json                     stubs/*.js
  screen.json                        derived/<profile>.json   <-- 交叉产物
  window.json
  window-names.json
  window-descriptors.json（可选）
  proto-arity.json       （可选）
  navigator-names.json
  computed-style.json
  plugins.json
  perf-memory.json
  webgl.json
          \                               /
           v                             v
         src/LokiVm/loader.js :: build(config)
           |
           +--> prelude  （lokiVm.memory.* 注入：先 profile，再 target，最后内联覆盖）
           +--> postlude （targets/<target>/stubs/*.js：所有通用桩与 ZFinalize 之后加载）
           +--> report   （已加载清单与元数据报告）
```

### 各数据轴职责与仓库卫生边界

| 数据轴 | 目录位置 | 绑定对象 | 典型内容 | Git 隔离策略 |
|---|---|---|---|---|
| **`profile`** | `profiles/<name>/` | 浏览器构建 + 本机硬件 + 系统设置 | `navigator`、`screen`、`window` 指标与描述符、`CSSStyleDeclaration` 值/名/顺序、`plugins`、`performance.memory`、`webgl`、时区、`requires.nodeFlags`、不透明 `provenance` | 真实画像由 `profiles/.gitignore` 挡在仓外，只提交合成 `_example/` |
| **`target`** | `targets/<name>/` | 单次运行上下文与目标配置 | `location`、初始 `cookie`、`internalGlobals`、自定义 `memory` 键值、可选后置 `stubs/*.js`、可选默认 `profile` | 真实 `target.json` 由 `targets/.gitignore` 挡在仓外，只提交 `target.example.json` 与 `_example/` |
| **`derived`** | `targets/<target>/derived/<profile>.json` | `target × profile` 交叉产物 | 依赖具体绘制内容与渲染后端的结果：`canvas`（`toDataURL` / `bySize`）、`webgl.getParameter` 录值 | 随本地真实 target 保留在本地 |

### `loader.build(config)` 的严格覆盖优先级

1. **先解析 `target` 清单**（读 `target.json`，不存在时回退 `target.example.json`，保证克隆仓库后 `_example` 零配置可用），以获取目标声明的默认 `target.profile`。
2. 确定最终画像名：`profileName = config.profile || targetLoaded.profile`。
3. **先注入 `profile` prelude**：提前校验 `manifest.requires.nodeFlags` 是否都出现在 `process.execArgv`（缺 `--allow-natives-syntax` 等必需参数时立即明确报错），写入 `lokiVm.memory.*`，并自动打开 `lokiVm.memory.config.reshapeErrorStack = true`。
4. **再注入 `target` prelude**：如存在 `derived/<profile>.json` 则写入 `canvasData` 与 `webglParams`，随后写入 `locationData`、`cookie`、`internalGlobals` 及 `t.memory.*`，使 target 覆盖 profile 默认值。
5. **最后应用运行时内联覆盖**：`config.locationData`（浅合并到 target 的 `location` 上）、`config.cookie` 与 `config.initialDom`。随请求变化的查询参数、临时会话 cookie 或页面动态 `<meta>`/`<script>` 初始节点应通过这里传入，而不是写死在磁盘文件里。

---

## 3. 七阶段拼装与收口对齐管线

[`src/LokiVm/lokiVm.node.js`](../src/LokiVm/lokiVm.node.js) 将所有运行时工具与浏览器桩按固定顺序拼成一段完整源码供 `node:vm` 执行。每个文件拼接处强制插入独立分号 `\r\n;\r\n`，避免前一个文件以无分号表达式结尾、后一个文件以 `(function(){ ... })()` 开头时因 JS 自动分号插入（ASI）失效而误解析为函数调用。

```text
阶段 1：核心工具层      src/LokiVm/tools/tools.node.js
                        vm_memory -> vm_safefunction -> vm_print -> vm_proxy -> vm_tools -> vm_plugins -> vm_end
阶段 2：用户配置开关    lokiVm.memory.config.<key> = JSON.stringify(config[key])
                        （自动跳过数据字段 profile / target / locationData / cookie）
阶段 3：数据注入前奏    loader.build(config).prelude（profile -> target -> 运行时内联覆盖）
阶段 4：通用 Web 桩     52 个 browser/*.js + 16 个 HTMLElements/*.js
                        （CSSOM -> EventTarget/Node/Element/HTMLElement -> URL/Observer/Crypto/SecureContext/Worker
                         -> Window/Timers/Location/Navigator/History/Screen/Storage/Image/XHR/Audio/Plugins
                         -> HTMLElements + Canvas2DComplete -> Document/DocumentURL/DocumentAll
                         -> ElementIdentity -> NodeTree -> XPath -> InitialDom）
阶段 5：对齐与收口链    严格 7 步先后顺序：
                        1) ErrorStack.js   — 按需将 Error().stack 整形成单行 eval 栈帧
                        2) WindowFlags.js  — 精确设置布尔/null 标志位并屏蔽泄漏的 SharedArrayBuffer
                        3) SealNames.js    — 为匿名数据函数桩补全 fn.name 并重新 safefunction
                        4) WindowAlign.js  — 按 window-descriptors.json 对齐 window 名单与 6 位描述符签名
                        5) FnArity.js      — 按 windowDescriptors.fnLength / proto-arity.json 修正 fn.length
                        6) ZFinalize.js    — 锁定窗口拓扑并动态隐藏框架内部全局符号
                        7) NativeShape.js  — 用简写方法包装小写函数，去掉 .prototype/.arguments/.caller
阶段 6：目标后置补桩    data.postlude（targets/<target>/stubs/*.js）+ 可选 prelude 片段
阶段 7：统一沙箱执行    src/runner.js 执行环境引导 + 目标脚本 + 可选 after 片段
```

### 为什么阶段 5 的 7 步顺序不能打乱？

- **`WindowFlags` 必须早于 `WindowAlign`**：`WindowFlags` 先写入精确类型值（`isSecureContext = true`、`crossOriginIsolated = false`、`opener = null`、`closed = false`）并删掉 Node 泄漏的 `SharedArrayBuffer`，这样 `WindowAlign` 只修正描述符属性而不会误补空函数/空对象占位。
- **`SealNames` 必须早于 `WindowAlign` 与 `NativeShape`**：扫描 `window` 构造器/原型及核心实例（`document`/`navigator`/`location`/`screen`/`history`）的数据属性，为匿名函数补名并重新伪装，同时跳过 `constructor`/`prototype`/`caller`/`callee`/`arguments` 及 accessor，既不触发 getter 副作用也避免污染 `Function.prototype`。
- **`FnArity` 夹在 `WindowAlign` 与 `NativeShape` 之间**：`WindowAlign` 新补出的全局占位函数也需要修正 `fn.length`，而 `NativeShape` 生成的简写包装器会读取原函数的 `length`，所以 `FnArity` 必须先跑完。
- **`ZFinalize` 早于 `NativeShape`**：`ZFinalize` 会重写 `Object.getOwnPropertyNames`/`keys`/`entries`/`values`，把 `NativeShape` 放在最后，可以顺带把这些替换过的辅助函数也整形成原生形状（`["length", "name"]`）。

---

## 4. 统一执行与异常上下文保留（`src/runner.js`）

[`src/runner.js`](../src/runner.js)（由 [`index.js`](../index.js) 公开导出为 `runInRuntime`）收口了上下文构建与执行逻辑：

1. 基于 `options.sandbox` 创建浅拷贝对象并调用 `vm.createContext(ctx)`；
2. 读取 `options.file`（绝对路径或相对 `src/`）与/或内联 `options.code`；
3. 调用 `LokiVm.run(options.config, options.prelude)` 生成环境源码；
4. 在 `vm.runInContext(lokiVmCode + targetCode + after, ctx, { filename })` 中执行；
5. **异常时保留部分上下文**：若目标脚本在执行中途抛错，`runner.js` 会把已执行过的沙箱挂到异常对象上再重新抛出：
   ```js
   e.lokiCtx = ctx;
   e.runtimeContext = ctx;
   ```
   这样调用方与 CLI（`bin/lensku-runtime.js run ... --json`）仍能读取脚本在抛错前已经写入的 `document.cookie`、`window.xhrResult` 或 `window.__navigations`，极大降低定位半程报错的排障成本。

---

## 5. 内部符号隐藏机制（`ZFinalize.js`）

在 `node:vm` 顶层用 `var` 声明的内部辅助对象（如 `lokiVm`、`cSSStyleDeclaration`、`element`、`pluginArray`、`ctx`、`wrc` 等）都会落在全局 `window` 上。若不做收口，脚本枚举 `Object.getOwnPropertyNames(window)`、`Object.keys(window)` 或 `for (var k in window)` 会看到几十个不属于浏览器的多余属性。

[`src/LokiVm/browser/ZFinalize.js`](../src/LokiVm/browser/ZFinalize.js) 通过两件事完成收口（受 `config.hideInternals` 控制，默认 `true`）：

1. **窗口拓扑一致性**：锁定顶层页面恒等关系 `window === self === parent === top === frames`、`window.length === 0`、`window.opener === null`。
2. **动态不可枚举隐藏（只藏不删）**：
   - 维护基础名单 `lokiVm.memory.internalGlobals`（`WindowAlign.js` 与目标 `stubs/*.js` 可继续追加）；
   - 当加载了含 `windowDescriptors` 的 profile 时，动态扫描 `window` 上所有可配置、可枚举、但真实浏览器名单里没有的自有属性，将它们重新定义为 `enumerable: false`，使 `for...in`、`Object.keys`、展开运算符和 `JSON.stringify` 自然干净；
   - 针对 `o === window` 过滤 `Object.getOwnPropertyNames` / `keys` / `entries` / `values`；
   - **为什么只藏不删？** 直接 `delete` 会误删调用方通过 `sandbox` 注入的参数或桩之间惰性引用的内部变量，导致脚本运行时报 `ReferenceError`。只藏不删在保证执行稳定的同时对齐枚举结果。

---

## 6. 安全边界声明

详见 [`SECURITY.md`](../SECURITY.md)：

> **`node:vm` 不是防不可信恶意代码的安全沙箱，严禁直接用来执行来源不可信或可能恶意的脚本。**

运行在 `node:vm` 中的代码可能通过原型链、异常对象、宿主回调或 V8 内部机制逃逸到宿主 Node.js 进程；可选参数 `--allow-natives-syntax` 也会向被执行代码暴露 V8 内部语法（`%GetUndetectable()`）。

- Wave 1 刻意**不包含内置 HTTP 执行服务**、保持 **0 第三方依赖**，避免引入无鉴权远程代码执行风险面；
- 若需分析第三方不受信任脚本，务必将 Lensku Runtime 运行在无特权、隔绝凭据与网络的一次性容器或微虚拟机（microVM）中。

---

## 延伸阅读

- [`webidl-parity-and-tracing.zh-CN.md`](webidl-parity-and-tracing.zh-CN.md) — Web IDL 仿真清单、Proxy 缺口追踪与 Wave 1 能力边界。
- [`cli-api-and-cdp.zh-CN.md`](cli-api-and-cdp.zh-CN.md) — 零依赖 CLI、编程 API、CDP 画像采集/漂移校验与排错手册。
- [`profiles-and-targets.md`](profiles-and-targets.md) — `profile × target` 数据模型速览。
- [`ai-reference.md`](ai-reference.md) — AI Agent 专用高密度单文件参考手册（英文规范版）。
