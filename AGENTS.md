# AGENTS.md — Lensku Runtime

Operational contract for AI coding agents (Claude Code, Codex, Antigravity, Cursor) working in or using `milesqi88/lensku-runtime`.

## 1. Zero-Dependency Commands (Node.js >= 21, NO `npm install`)

```bash
# List available profiles/ and targets/
node bin/lensku-runtime.js list --json

# Execute inline JS or a file inside the emulated browser VM (structured JSON output)
node bin/lensku-runtime.js run -e "window.__out__ = { href: location.href, ua: navigator.userAgent, navOwn: Object.getOwnPropertyNames(navigator).length }" --pick __out__ --json
node bin/lensku-runtime.js run path/to/script.js --profile _example --target _example --pick __out__ --json

# Pipe JS via stdin and evaluate an expression after execution
echo "window.__sig__ = btoa(location.hostname);" | node bin/lensku-runtime.js run - --expr "window.__sig__" --json

# Enable Proxy missing-API tracing
node bin/lensku-runtime.js run script.js --proxy --print

# Full regression & synthetic parity verification (< 2s)
npm test
npm run verify:local
npm run verify:local:standard
```

## 2. Live Browser Profile Capture & Drift Check (CDP)

```bash
# Requires a local Chromium/Chrome instance running with --remote-debugging-port=9222
node bin/lensku-runtime.js capture my-local-chrome
node bin/lensku-runtime.js verify my-local-chrome
```

## 3. Repository Map

- `bin/lensku-runtime.js` — Zero-dependency CLI (`run`, `list`, `capture`, `verify`)
- `index.js` — Public Node.js API (`runInRuntime`, `createRuntimeCode`, `loadProfileAndTarget`)
- `src/runner.js` — Unified `node:vm` context runner (attaches `error.runtimeContext` on throw)
- `src/LokiVm/` — Browser environment bootstrap assembler, loader, Web IDL/DOM/BOM stubs
- `tools/capture.js` & `tools/verify.js` — Zero-dependency CDP profile capture and drift detector
- `profiles/_example/` & `targets/_example/` — Synthetic fixtures (real local profiles/targets are gitignored)
- `test/env-smoke.js` & `test/cli-smoke.js` — Automated regression suites

## 4. Verification & Security Boundaries

- Run `npm test && npm run verify:local && npm run verify:local:standard` after any change.
- `node:vm` is **not** a security sandbox for untrusted/malicious JS; only run trusted or container-isolated scripts.
- Never commit real captured `profiles/<name>/` or `targets/<name>/target.json` files.
- Public license is **Apache License 2.0** (`LICENSE` + `NOTICE`).

## 5. Lensku Ecosystem Handoff

- Script still heavily obfuscated before replay? → Run `milesqi88/lensku-ast` first
- Need ground-truth browser API telemetry & missing property checklist? → Capture with `milesqi88/lensku-lab`
- Need real headless/headed Chromium automation + MCP? → Run `milesqi88/lensku-browser`
