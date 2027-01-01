<p align="center">
  <a href="https://lensku.com/runtime/">
    <img src="https://raw.githubusercontent.com/milesqi88/lensku/main/brand/banners/social-preview-runtime-1280x640.png" alt="Lensku Runtime" width="100%" />
  </a>
</p>

# Lensku Runtime

> **Node.js Browser Environment Emulation & Local Script Parity Testing Runtime** — powered by a decoupled **`profile × target`** architecture over `node:vm` (internal Loki engine core).

[中文文档 (README.zh-CN.md)](./README.zh-CN.md) · [Homepage](https://lensku.com/runtime/) · [License Policy](https://lensku.com/license/) · [Security Policy](./SECURITY.md)

> **Open Source — Apache License 2.0:** Lensku Runtime is open-source software licensed under the **Apache License 2.0** ([`LICENSE`](./LICENSE) · [`NOTICE`](./NOTICE)) — free for personal and commercial use, modification, and distribution. The `Lensku` name and logo remain trademarks of Miles Qi / Lensku (Apache-2.0 Section 6).

---

## Start with Your AI Agent (Recommended — 1-Click Copy)

The fastest way to use **Lensku Runtime** is through your AI coding agent (**Claude Code, Codex, Cursor, or Antigravity**). Click the **Copy** icon in the top-right corner of the box below and paste it directly into your agent — **zero `npm install` required** (Node.js >= 21):

```text
Clone https://github.com/milesqi88/lensku-runtime.git into ./lensku-runtime and read its AGENTS.md and skills/lensku-runtime/SKILL.md.
Then verify the zero-dependency runtime locally (no npm install required):
1. Run `node bin/lensku-runtime.js list --json`.
2. Run `node bin/lensku-runtime.js run -e "window.__out__ = { href: location.href, navOwn: Object.getOwnPropertyNames(navigator).length, body: document.body.tagName }" --pick __out__ --json`.
3. Run `npm test && npm run verify:local` to confirm browser-parity checks pass.
Report the output and wait for the JavaScript file I want to execute or debug in this runtime.
```

> Built-in agent files: [`AGENTS.md`](AGENTS.md) · [`llms.txt`](llms.txt) · [`docs/ai-reference.md`](docs/ai-reference.md) ([online `.txt`](https://lensku.com/llms/runtime.txt)) · [`skills/lensku-runtime/SKILL.md`](skills/lensku-runtime/SKILL.md)

<details>
<summary><strong>Manual Quick Start (Zero-Dependency CLI)</strong></summary>

```bash
git clone https://github.com/milesqi88/lensku-runtime.git
cd lensku-runtime

# 1. Execute browser-targeted JS directly from the CLI and inspect structured JSON output
node bin/lensku-runtime.js run -e "window.__out__ = { href: location.href, navOwn: Object.getOwnPropertyNames(navigator).length, body: document.body.tagName }" --pick __out__ --json

# 2. Run core smoke + CLI tests + 8-group browser-parity verification (< 2s)
npm test && npm run verify:local
```

</details>

---

## Highlights

- **Zero Third-Party npm Dependencies**: Runs purely on Node.js `>= 21` built-in APIs (`node:vm`, `fs`, `path`, native `fetch`, and `WebSocket`). No `npm install` required.
- **Two Orthogonal Axes (`profile × target`)**:
  - **`profile`** (`profiles/<name>/`): Browser build + machine/OS environment facts (`navigator`, `screen`, `window` metrics & descriptors, `CSSStyleDeclaration` lists, `plugins`, `performance.memory`, `webgl`, `timezone`, and optional `provenance` hash).
  - **`target`** (`targets/<name>/`): Execution context overrides (`location`, initial `cookie`, `initialDom`, and optional postlude stubs).
- **Capture & Drift Verification First-Class Tools**: Built-in zero-dependency CDP scripts (`tools/capture.js` & `tools/verify.js`) capture live browser profiles and detect environment drift with non-zero exit codes.
- **Web IDL & Browser Parity Details**:
  - Native `Error` preservation (`message`, `stack`, `instanceof`, native `toString` shape)
  - `Navigator` with zero own properties, `Illegal invocation` on prototype getters, and same-realm frozen `navigator.languages`
  - Blink-compatible `CSSStyleDeclaration` (camelCase own properties + kebab-case `in` named property getter via `Proxy`)
  - `HTMLIFrameElement` `contentWindow` lifecycle (`null` before insertion, `[object Window]` while attached, `null` after removal)
  - `document.all` `[[IsHTMLDDA]]` semantics via optional `--allow-natives-syntax` (gracefully degrades without the flag)
  - Hidden internal runtime symbols via `ZFinalize` (`Object.getOwnPropertyNames` / `Object.keys` / `for...in` clean)

---

## 3-Minute Zero-Network Local Verification

No network access, browser instance, or `npm install` is needed to verify the runtime locally:

```bash
git clone https://github.com/milesqi88/lensku-runtime.git
cd lensku-runtime

# 1. Run core environment smoke tests
npm test

# 2. Run 8-group synthetic browser-parity verification (with V8 natives syntax)
npm run verify:local

# 3. Verify graceful degradation under standard Node.js (without --allow-natives-syntax)
npm run verify:local:standard
```

All commands complete in under 2 seconds using the built-in synthetic `profiles/_example/` and `targets/_example/` fixtures.

---

## Programmatic Usage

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

Exported APIs from [`index.js`](./index.js):

- `createRuntimeCode(config, prelude)` — builds the full browser-environment bootstrap script string.
- `runInRuntime(options)` — creates a `node:vm` context, loads the runtime + target script, and extracts results (preserving `error.runtimeContext` if the script throws after mutating state).
- `loadProfileAndTarget(config)` — resolves `profile` and `target` definitions into prelude/postlude snippets and a load report.

---

## Capturing & Verifying Real Local Browser Profiles

Real profiles and `target.json` files are ignored by `.gitignore` and should never be committed.

```bash
# 1. Start a local Chromium/Chrome instance with remote debugging enabled
chrome --remote-debugging-port=9222

# 2. Capture a profile snapshot from the live browser
node tools/capture.js my-local-chrome

# 3. Later, check whether display scaling, browser version, or memory limits drifted
node tools/verify.js my-local-chrome
```

See [`docs/README.md`](./docs/README.md) for the full documentation suite:
- [`docs/architecture.md`](./docs/architecture.md) ([中文](./docs/architecture.zh-CN.md)) — `profile × target` architecture, 7-stage bootstrap pipeline, `ZFinalize`, and `node:vm` security boundaries
- [`docs/webidl-parity-and-tracing.md`](./docs/webidl-parity-and-tracing.md) ([中文](./docs/webidl-parity-and-tracing.zh-CN.md)) — Web IDL / DOM / BOM / CSSOM parity matrix, Proxy missing-API tracing, and Wave 1 boundaries
- [`docs/cli-api-and-cdp.md`](./docs/cli-api-and-cdp.md) ([中文](./docs/cli-api-and-cdp.zh-CN.md)) — Zero-dependency CLI, `index.js` API, CDP capture/verify workflow, and troubleshooting
- [`docs/ai-reference.md`](./docs/ai-reference.md) — Single-file AI agent reference (also served at https://lensku.com/llms/runtime.txt)
- [`docs/profiles-and-targets.md`](./docs/profiles-and-targets.md) — Concise `profile × target` schema and `provenance` overview

---

## Repository Layout

```text
index.js                      Public Node.js module entrypoint
src/
  runner.js                   Unified node:vm context runner
  LokiVm/
    lokiVm.node.js            Environment bootstrap assembler
    loader.js                 profile x target data loader
    tools/                    Internal runtime helpers (safefunction, proxy, memory)
    browser/                  DOM / BOM / Web API stubs + HTMLElements/
tools/
  cdp.js                      Zero-dependency CDP client (fetch + WebSocket)
  fingerprint-probe.js        Read-only browser environment probe
  capture.js                  Capture profile snapshot via CDP
  verify.js                   Compare stored profile against live browser
profiles/_example/            Synthetic schema example (real profiles gitignored)
targets/_example/             Synthetic target adapter example (target.json gitignored)
test/env-smoke.js             Zero-network core regression test suite
examples/local-verify/        3-minute zero-network synthetic parity demo
docs/profiles-and-targets.md  Architecture guide
```

---

## Security Boundary

`node:vm` is **not** a security sandbox for untrusted malicious JavaScript. Always run Lensku Runtime on trusted/controlled scripts or inside OS-level isolation (containers/VMs). See [`SECURITY.md`](./SECURITY.md) for full details.

---

## License

Licensed under the **Apache License 2.0** (OSI-approved Open Source). See [`LICENSE`](./LICENSE), [`NOTICE`](./NOTICE), [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md), and https://lensku.com/license/.

For commercial support or custom engineering inquiries, contact `hi@milesqi.com`.

---

## Development Note

This project involves AI-assisted development. All changes are verified through real builds and automated tests.
