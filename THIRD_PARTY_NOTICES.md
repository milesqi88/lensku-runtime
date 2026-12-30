# Third-Party Notices

Lensku Runtime (Wave 1) ships with **zero third-party npm runtime dependencies** (`"dependencies": {}` in `package.json`).

## Runtime Platform Dependencies

Lensku Runtime runs directly on standard Node.js built-in modules (`vm`, `fs`, `path`, `assert`, `fetch`, and `WebSocket`):

- **Node.js** (`>= 21.0.0`): Licensed under the MIT License (and respective bundled dependency licenses such as V8 under BSD-3-Clause). See the official Node.js LICENSE file distributed with your Node.js installation.
- **Chrome DevTools Protocol (CDP)**: `tools/cdp.js`, `tools/capture.js`, and `tools/verify.js` communicate over standard HTTP/WebSocket JSON-RPC with a user-supplied browser instance exposing `--remote-debugging-port`. No browser binary or third-party CDP client library is bundled in this repository.

## Authorship Boundary

All JavaScript modules, profile/target schemas, CDP probe utilities, verification examples, and documentation in this repository are original works governed by `LICENSE` (**Lensku Personal Use License 1.0**, Source Available).
