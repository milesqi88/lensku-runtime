---
name: lensku-runtime
description: Execute and debug browser-targeted JavaScript offline in Node.js using Lensku Runtime (Apache-2.0 zero-dependency node:vm browser emulation with profile x target isolation, Proxy tracing, and CDP profile capture/drift verification).
---

# Lensku Runtime Skill

Use this skill whenever the user wants to execute browser-dependent JS offline in Node.js, inspect missing Web APIs via Proxy tracing, capture a local Chrome profile over CDP, or verify browser-parity invariants.

## 1. Quick CLI Execution (Zero `npm install`, Node.js >= 21)

```bash
# Discover profiles & targets
node bin/lensku-runtime.js list --json

# Run a file or inline snippet and extract structured JSON result
node bin/lensku-runtime.js run <script.js> --profile _example --target _example --pick <globalVar> --json
node bin/lensku-runtime.js run -e "<js>" --expr "<expression>" --json

# Trace missing/accessed host properties
node bin/lensku-runtime.js run <script.js> --proxy --print
```

If the target script throws after mutating `document.cookie`, `--json` still returns `partialCookie` from `error.runtimeContext`.

## 2. Capture & Verify a Real Local Chrome Profile

```bash
# Start local Chrome with --remote-debugging-port=9222, then:
node bin/lensku-runtime.js capture <profile-name>
node bin/lensku-runtime.js verify <profile-name>
```

Never commit captured real profiles or `target.json` files (`.gitignore` excludes them).

## 3. Programmatic API

```js
const { runInRuntime } = require('./index.js');
const out = runInRuntime({ code: '...', config: { profile: '_example', target: '_example' }, pick: '__out__' });
```

## 4. Verification

```bash
npm test && npm run verify:local && npm run verify:local:standard
```
