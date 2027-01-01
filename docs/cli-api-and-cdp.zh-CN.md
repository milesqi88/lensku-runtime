# CLI、编程 API、CDP 画像采集与排错手册

> **运行要求**：Node.js `>= 21` · **无需 `npm install`** · **开源协议**：Apache-2.0

本手册涵盖零依赖 CLI（`bin/lensku-runtime.js`）、Node.js 编程接口（`index.js`）、零依赖 CDP 画像采集与漂移校验工具链（`tools/`）以及常见问题排查方法。

---

## 1. 零依赖 CLI（`bin/lensku-runtime.js`）

克隆仓库后无需安装任何依赖，直接执行 `node bin/lensku-runtime.js`（或 `npm run cli -- ...`；如执行过 `npm link` 可直接用 `lensku-runtime`）。

### 1.1 命令总览

| 子命令 | 用途 | 退出码 |
|---|---|---|
| `run [<file.js\|->] [options]` | 在仿真浏览器环境中运行 JS 文件、`stdin`（`-`）、内联 `-e` 代码或 `--expr` 表达式 | `0` 成功，`1` 报错/脚本抛异常 |
| `list [--json]` | 列出 `profiles/` 与 `targets/` 下的可用目录 | `0` |
| `capture <name> [--cdp <url>] [--provenance <json>]` | 通过 CDP 从运行中的浏览器抓取画像（委托 `tools/capture.js`） | `0` 成功，`1` 失败 |
| `verify <name> [--cdp <url>] [--provenance-hash <hash>]` | 将本地画像与实时浏览器对拍检测漂移（委托 `tools/verify.js`） | `0` 无漂移，`1` 有漂移或出错 |
| `--help` / `-h` | 打印帮助信息 | `0` |

> **CLI 启用 `document.all`（`[[IsHTMLDDA]]`）**：在脚本路径前传入 Node 原生参数即可：
> `node --allow-natives-syntax bin/lensku-runtime.js run ...`

### 1.2 `run` 参数全表

| 参数 | 默认值 | 说明 |
|---|---|---|
| `<file.js>` 或 `-` | *（可选）* | 从文件路径（相对 `process.cwd()`）或标准输入（`-`）读取 JS；可与 `-e` 组合使用（`-e` 拼在文件/stdin 之后）。 |
| `-e`, `--eval <code>` | *（可选）* | 直接传入内联 JavaScript 代码片段。 |
| `--profile <name>` | `_example` | `profiles/` 下的浏览器画像目录名。 |
| `--target <name>` | `_example` | `targets/` 下的目标适配目录名。 |
| `--pick <globalName>` | *（无）* | 从 VM 沙箱提取全局变量 `ctx[globalName]` 作为输出。 |
| `--expr <jsExpr>` | *（无）* | 在脚本执行后求值 `globalThis.__lensku_cli_expr__ = (<jsExpr>);` 并返回结果（优先级高于 `--pick`）。 |
| `--proxy` | `false` | 开启核心宿主对象的 Proxy `get`/`set` 属性追踪日志（通过 `console.log` 输出到 `stdout`）。 |
| `--print` | `false` | 设置 `lokiVm.memory.config.print = true`（当前 `vm_print.js` 为预留占位，实际追踪请使用 `--proxy`）。 |
| `--json` | `false` | 输出结构化 JSON（推荐 AI Agent 与脚本调用）。注意：不要与 `--proxy` 同时使用，避免追踪文本混在 JSON 前导致解析失败。 |

### 1.3 `--json` 返回结构契约

#### `list --json`
```json
{
  "profiles": ["_example"],
  "targets": ["_example"]
}
```

#### `run --json`（执行成功，退出码 `0`）
传入 `--pick` 或 `--expr` 时：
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

未传 `--pick` / `--expr` 时，`picked` 为 `null`，`result` 返回默认摘要对象：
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

#### `run --json`（脚本抛错或失败，退出码 `1`）
即使脚本在执行中途抛出异常，若此前已写入 `document.cookie`，仍会从 `err.runtimeContext.document.cookie` 提取并返回 `partialCookie`：
```json
{
  "ok": false,
  "profile": "_example",
  "target": "_example",
  "error": "boom",
  "partialCookie": "cli_err_cookie=1"
}
```
（未写入 cookie 或上下文尚未建成时，`partialCookie` 为 `null`。）

### 1.4 常用 CLI 示例

```bash
# 1. 查看可用 profile 与 target
node bin/lensku-runtime.js list --json

# 2. 执行内联脚本并结构化提取结果
node bin/lensku-runtime.js run \
  -e "window.__out__ = { href: location.href, navOwn: Object.getOwnPropertyNames(navigator).length, body: document.body.tagName };" \
  --pick __out__ --json

# 3. 通过 stdin 管道输入脚本并求值表达式
echo 'window.__val__ = navigator.languages.length > 0 ? "ok" : "bad";' \
  | node bin/lensku-runtime.js run - --expr "window.__val__" --json

# 4. 启用 --allow-natives-syntax 验证 document.all [[IsHTMLDDA]]
node --allow-natives-syntax bin/lensku-runtime.js run \
  -e "window.__all__ = { type: typeof document.all, looseNull: document.all == null, len: document.all.length };" \
  --pick __all__ --json

# 5. 开启 Proxy 追踪定位缺失 Web API（不带 --json）
node bin/lensku-runtime.js run path/to/script.js --proxy
```

---

## 2. Node.js 编程接口（`index.js`）

[`index.js`](../index.js) 零依赖导出 3 个核心函数：

### 2.1 `runInRuntime(options)`
创建独立 `node:vm` 上下文、加载仿真环境、运行目标脚本并提取结果。

```js
'use strict';

const { runInRuntime } = require('./index.js');

const out = runInRuntime({
  // file: 'path/to/script.js',        // 可选：绝对路径或相对 src/
  code: `
    document.cookie = 'demo=1; path=/';
    window.__result__ = {
      href: location.href,
      origin: window.origin,
      cookie: document.cookie,
      languagesFrozen: Object.isFrozen(navigator.languages)
    };
  `,
  sandbox: { __seed__: 'example-seed' }, // 可选：注入沙箱的初始变量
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
  prelude: '',                          // 可选：环境之后、目标代码之前执行
  after: 'lokiVm.runTimers({ maxTicks: 1000, maxVirtualMs: 5000 });', // 可选：目标代码之后执行
  pick: '__result__',                   // 全局键名、提取函数 (ctx) => val，省略则返回整个 ctx
  filename: 'parity-check.js'           // 堆栈中的虚拟文件名
});

console.log(out);
```

**异常时读取部分已写入状态**：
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

> **跨 Realm 断言提示**：VM 内创建的数组继承自沙箱的 `Array.prototype`。在宿主测试中使用 `assert.deepStrictEqual` 时，先用 `Array.from(vmArr)` 或 JSON 往返归一化，避免因跨 realm 原型不同误报失败。

### 2.2 `createRuntimeCode(config, prelude)`
仅生成完整环境引导源码字符串，不创建 VM 上下文，适合需要自行管理 `vm.createContext` 或缓存 `vm.Script` 的调用方。

### 2.3 `loadProfileAndTarget(config)`
独立解析 `profile` 与 `target` 配置并返回 `{ prelude, postlude, report }`。

---

## 3. 零依赖 CDP 画像采集与漂移校验（`tools/`）

`tools/` 仅依赖 Node.js `>= 21` 内建的全局 `fetch` 与 `WebSocket`，无需安装 Playwright 或 Puppeteer。

### 3.1 工具分工
- [`tools/cdp.js`](../tools/cdp.js)：通过 `PUT <cdp>/json/new?about:blank` 打开干净空白页、建立 WebSocket 会话并执行 `Runtime.evaluate`（30 秒超时），`close()` 时自动关闭临时标签页。
- [`tools/fingerprint-probe.js`](../tools/fingerprint-probe.js)：`capture.js` 与 `verify.js` 共用的**严格只读零插桩探针**，采集 `navigator`（含 `userAgentData`）、`screen`/`window` 指标、`windowNames`/`documentNames`/`navigatorNames`、带 6 位描述符签名 `sig` 的 `windowDescriptors`、`computedStyle`（值/名/顺序/计数）、`plugins`、`performanceMemory`、`webgl` 与 `meta`（含时区与 `chromeVersion`）。

### 3.2 采集本机浏览器画像（`tools/capture.js`）

```bash
# 1. 启动开启远程调试端口的本地 Chrome / Chromium
chrome --remote-debugging-port=9222

# 2. 抓取画像到 profiles/<name>/（默认被 .gitignore 忽略）
node bin/lensku-runtime.js capture my-chrome
# 或直接运行：
node tools/capture.js my-chrome --cdp http://localhost:9222

# 可选：写入由外部浏览器管理器提供的不透明 provenance 元数据
node tools/capture.js my-chrome \
  --cdp http://localhost:9222 \
  --provenance '{"source":"local-manager","id":"dev-01","hash":"sha256:..."}'
```

采集输出包含 `manifest.json`、`navigator.json`、`screen.json`、`window.json`、`window-names.json`、`window-descriptors.json`、`navigator-names.json`、`computed-style.json`、`plugins.json`、`perf-memory.json`、`webgl.json`。重抓同一画像时会自动保留人工维护的 `requires.nodeFlags` 与 `provenance`。

### 3.3 检测画像漂移（`tools/verify.js`）

```bash
node bin/lensku-runtime.js verify my-chrome
# 指定调试端口并校验 provenance 哈希：
node tools/verify.js my-chrome \
  --cdp http://localhost:9222 \
  --provenance-hash 'sha256:...'
```

- **退出码 `0`**：存档画像与当前浏览器完全一致（核对 Chrome 版本、时区与偏移、屏幕/窗口指标、`jsHeapSizeLimit`、`window` 自有/可枚举名单、`Navigator.prototype` 名单、计算样式名单与长度、`navigator` 字段、WebGL 字符串与扩展、plugins 名单及可选 `provenance.hash`）。
- **退出码 `1`**：逐项打印存档值 vs 实时值差异并提示重抓命令，可直接接入本地任务前置检查。

---

## 4. 内置离线验证命令与常见问题排错

### 内置离线回归与验收
```bash
npm test                      # test/env-smoke.js（15 项）+ test/cli-smoke.js（4 项）
npm run verify:local          # examples/local-verify/run.js（启用 natives 语法，8/8 全过）
npm run verify:local:standard # examples/local-verify/run.js（标准 Node，7 PASS / 1 SKIP，退出码 0）
```

### 常见排错对照表

| 现象 | 根因 | 处理方式 |
|---|---|---|
| 报错 `profile "<name>" 要求 node 带这些参数... --allow-natives-syntax` | `manifest.requires.nodeFlags` 声明了需要 `--allow-natives-syntax`，但当前 Node 未传该参数。 | 改用 `node --allow-natives-syntax ...` 启动；若目标脚本不依赖 `document.all`，可清空 `requires.nodeFlags`。 |
| `document.all` 为 `undefined` / `verify:local` 第 7 组显示 `SKIP` | 未传 `--allow-natives-syntax`。 | 正常降级行为；需要测试 `document.all` 时加上 `--allow-natives-syntax`。 |
| `run --proxy --json` 输出无法 `JSON.parse` | `vm_proxy.js` 用 `console.log` 向 `stdout` 打印追踪行，混在 JSON 之前。 | 用 `--proxy` 排查缺口时去掉 `--json`；验收结构化结果时去掉 `--proxy`。 |
| `setTimeout` 或 `indexedDB.open` 回调从未触发 | `Timers.js` 为虚拟时钟队列，默认不自动排空。 | 在 `after` 或 `--expr` 中显式调用 `lokiVm.runTimers({ maxTicks: 5000, maxVirtualMs: 10000 })`。 |
| 宿主侧 `assert.deepStrictEqual` 对比 VM 数组报错 | VM realm 与宿主 Node 的 `Array.prototype` 不同。 | 用 `Array.from(arr)` 或 JSON 往返转为宿主数组后再比对。 |
| CDP 报 `连不上 http://localhost:9222` | 浏览器未开调试端口，或已有 Chrome 主进程吞掉了新启动参数。 | 指定独立 `--user-data-dir=/tmp/chrome-cdp --remote-debugging-port=9222` 启动，并用 `curl http://127.0.0.1:9222/json/version` 验证端口就绪。 |
| 脚本依赖目标专属全局变量 | 通用框架不内置任何站点专属全局。 | 在本地新建 `targets/<name>/target.json`（已 gitignore）与 `targets/<name>/stubs/site.js`；若不想让补桩顶层变量进入 `window` 枚举，登记到 `internalGlobals`。 |
