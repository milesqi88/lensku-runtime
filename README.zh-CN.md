<p align="center">
  <a href="https://lensku.com/runtime/">
    <img src="https://raw.githubusercontent.com/milesqi88/lensku/main/brand/banners/social-preview-runtime-1280x640.png" alt="Lensku Runtime" width="100%" />
  </a>
</p>

# Lensku Runtime

> **基于 `node:vm` 的 Node.js 浏览器环境仿真与本地脚本行为对比框架** —— 采用 **`profile × target`** 双轴分离架构（底层基于内部 Loki 引擎内核）。

[English README](./README.md) · [项目主页](https://lensku.com/runtime/) · [授权说明](https://lensku.com/license/) · [安全边界](./SECURITY.md)

> **开源许可 — Apache License 2.0：** 本项目采用 **Apache License 2.0**（[`LICENSE`](./LICENSE) · [`NOTICE`](./NOTICE)）开源，个人与商业用途均可免费使用、修改与分发。`Lensku` 名称与图标商标权归 Miles Qi / Lensku 保留（Apache-2.0 第 6 条）。

---

## 用 AI Agent 一键上手（推荐 · 点击右上角复制）

使用 **Lensku Runtime** 最快的方式是直接交给你的 AI 编程助手（**Claude Code / Codex / Cursor / Antigravity**）。点击下面代码块右上角的**「复制」按钮**，粘贴发给 Agent，**无需 `npm install`**（Node.js >= 21）几秒钟就能跑起来：

```text
请先执行 `git clone https://github.com/milesqi88/lensku-runtime.git ./lensku-runtime`，然后阅读仓库内的 AGENTS.md 和 skills/lensku-runtime/SKILL.md。
接着帮我完成零依赖本地验活（无需 npm install）：
1. 运行 `node bin/lensku-runtime.js list --json` 查看可用画像；
2. 运行 `node bin/lensku-runtime.js run -e "window.__out__ = { href: location.href, navOwn: Object.getOwnPropertyNames(navigator).length, body: document.body.tagName }" --pick __out__ --json`；
3. 运行 `npm test && npm run verify:local` 确认回归与浏览器行为等价校验全部通过。
汇报结果后，等待我发给你需要离线运行或补环境排查的 JS 脚本。
```

> 仓库内置 AI 规范：[`AGENTS.md`](AGENTS.md) · [`llms.txt`](llms.txt) · [`docs/ai-reference.md`](docs/ai-reference.md)（[在线纯文本](https://lensku.com/llms/runtime.txt)） · [`skills/lensku-runtime/SKILL.md`](skills/lensku-runtime/SKILL.md)

<details>
<summary><strong>手工命令行快速上手（零依赖 CLI）</strong></summary>

```bash
git clone https://github.com/milesqi88/lensku-runtime.git
cd lensku-runtime

# 1. 直接用 CLI 在仿真浏览器环境里跑一段 JS，并输出结构化 JSON 结果
node bin/lensku-runtime.js run -e "window.__out__ = { href: location.href, navOwn: Object.getOwnPropertyNames(navigator).length, body: document.body.tagName }" --pick __out__ --json

# 2. 运行核心回归 + CLI 测试 + 8 组浏览器行为等价校验（< 2 秒）
npm test && npm run verify:local
```

</details>

---

## 核心特性

- **零第三方 npm 运行时依赖**：完全基于 Node.js `>= 21` 内建模块（`node:vm`、`fs`、`path`、原生 `fetch` 与 `WebSocket`），克隆即可运行，无需 `npm install`。
- **`profile × target` 双轴解耦**：
  - **`profile`**（`profiles/<name>/`）：绑定浏览器构建与本机环境事实（`navigator`、`screen`、`window` 指标与描述符、`CSSStyleDeclaration` 清单、`plugins`、`performance.memory`、`webgl`、时区及可选 `provenance` 哈希）。
  - **`target`**（`targets/<name>/`）：绑定单次运行上下文与目标配置（`location`、初始 `cookie`、`initialDom` 及可选后置补桩）。
- **一等公民的 CDP 采集与漂移校验**：内置零依赖 `tools/capture.js` 与 `tools/verify.js`，从真实浏览器直接采集画像，并在分辨率、缩放或版本漂移时以非零退出码预警。
- **高保真 Web IDL / DOM / BOM 语义**：
  - 保留原生 `Error` 行为（`message`、`stack`、`instanceof` 及原生 `toString` 形态）
  - `Navigator` 零自有属性、原型 getter 的 `Illegal invocation` 校验、本 realm 冻结 `navigator.languages`
  - 对齐 Blink 的 `CSSStyleDeclaration`（驼峰自有属性 + `Proxy` 短横线具名属性 `in` 语义）
  - 规范的 `iframe.contentWindow` 生命周期（插入前 `null`、挂载后 `[object Window]`、移除后恢复 `null`）
  - 可选 `--allow-natives-syntax` 启用 `document.all` 的 `[[IsHTMLDDA]]` 语义（无该参数时自动平稳降级）
  - `ZFinalize` 隐藏运行时内部符号，保持 `window` 自有属性与可枚举名单干净

---

## 3 分钟零外网本地验收

无需联网、无需真实浏览器、无需 `npm install`，克隆后即可在 2 秒内完成全套本地校验：

```bash
git clone https://github.com/milesqi88/lensku-runtime.git
cd lensku-runtime

# 1. 运行核心环境冒烟回归测试
npm test

# 2. 运行 8 组纯合成浏览器特征对齐验收（启用 V8 natives 语法）
npm run verify:local

# 3. 验证标准 Node.js（不带 --allow-natives-syntax）下的平稳降级
npm run verify:local:standard
```

---

## 编程接口示例

```js
'use strict';

const { runInRuntime } = require('./index.js');

const result = runInRuntime({
  code: `
    window.__out__ = {
      href: location.href,
      navOwnCount: Object.getOwnPropertyNames(navigator).length,
      bodyTag: document.body.tagName,
      chromeKeys: Object.keys(window.chrome)
    };
  `,
  config: {
    profile: '_example',
    target: '_example',
    proxy: false,
    print: false
  },
  pick: '__out__'
});

console.log(result);
```

[`index.js`](./index.js) 导出以下通用接口：

- `createRuntimeCode(config, prelude)`：拼装浏览器仿真环境初始化源码。
- `runInRuntime(options)`：创建 `node:vm` 上下文并执行目标脚本；脚本抛错时自动保留 `error.runtimeContext` 以便检查已写入状态。
- `loadProfileAndTarget(config)`：按 `profile × target` 解析注入前置/后置代码与加载报告。

---

## 采集与对拍本机浏览器画像

真实画像与 `target.json` 默认被 `.gitignore` 忽略，不应提交进版本库。

```bash
# 1. 启动带远程调试端口的本地 Chrome / Chromium
chrome --remote-debugging-port=9222

# 2. 从运行中的浏览器采集一份画像
node tools/capture.js my-local-chrome

# 3. 定期对拍，检查分辨率、缩放、版本或内存上限是否发生漂移
node tools/verify.js my-local-chrome
```

完整深度技术文档见 [`docs/README.md`](./docs/README.md)：
- [`docs/architecture.zh-CN.md`](./docs/architecture.zh-CN.md)（[EN](./docs/architecture.md)）—— `profile × target` 双轴架构、七阶段拼装收口管线、`ZFinalize` 与 `node:vm` 安全边界
- [`docs/webidl-parity-and-tracing.zh-CN.md`](./docs/webidl-parity-and-tracing.zh-CN.md)（[EN](./docs/webidl-parity-and-tracing.md)）—— Web IDL / DOM / BOM / CSSOM 仿真清单、Proxy 缺口追踪与 Wave 1 边界
- [`docs/cli-api-and-cdp.zh-CN.md`](./docs/cli-api-and-cdp.zh-CN.md)（[EN](./docs/cli-api-and-cdp.md)）—— 零依赖 CLI、`index.js` 编程接口、CDP 画像采集/漂移校验与排错手册
- [`docs/ai-reference.md`](./docs/ai-reference.md) —— AI Agent 专用单文件参考手册（官网纯文本：https://lensku.com/llms/runtime.txt）
- [`docs/profiles-and-targets.md`](./docs/profiles-and-targets.md) —— `profile × target` 数据模型速览

---

## 目录结构

```text
index.js                      公开 Node.js 模块入口
src/
  runner.js                   统一 node:vm 执行封装
  LokiVm/
    lokiVm.node.js            仿真环境拼装入口
    loader.js                 profile × target 数据加载器
    tools/                    内部辅助模块（safefunction / proxy / memory）
    browser/                  DOM / BOM / Web API 桩与 HTMLElements/
tools/
  cdp.js                      零依赖 CDP 客户端（fetch + WebSocket）
  fingerprint-probe.js        只读浏览器特征采集脚本
  capture.js                  通过 CDP 抓取 profile
  verify.js                   将本地 profile 与实时浏览器对拍
profiles/_example/            纯合成画像示例（真实画像不入库）
targets/_example/             纯合成 target 示例（真实 target.json 不入库）
test/env-smoke.js             零外网核心回归测试
examples/local-verify/        3 分钟零外网合成对齐验收示例
docs/profiles-and-targets.md  双轴架构设计文档
```

---

## 安全边界声明

`node:vm` **不是**面向不可信恶意代码的安全隔离沙箱。请仅对受控脚本或在容器/虚拟机等操作系统级隔离环境中运行 Lensku Runtime。完整安全说明见 [`SECURITY.md`](./SECURITY.md)。

---

## 许可协议

本项目采用 **Apache License 2.0**（OSI 认证开源协议）。详见 [`LICENSE`](./LICENSE)、[`NOTICE`](./NOTICE)、[`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) 与 https://lensku.com/license/。

商业支持或定制合作请联系 `hi@milesqi.com`。

---

## 开发说明

本项目包含 AI 辅助开发。所有变更均经过真实编译与自动化测试验证。
