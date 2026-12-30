# Security Policy

## Execution Boundary Warning (`node:vm` is NOT a Security Sandbox)

Lensku Runtime executes JavaScript inside Node.js `node:vm` contexts to emulate browser DOM/BOM APIs for local script parity testing and environment analysis.

**`node:vm` is NOT a security mechanism and MUST NOT be used to run untrusted or potentially malicious code.**

As documented by the Node.js project, code running inside a `node:vm` context can escape to the host Node.js process through prototype chains, error objects, host callbacks, or V8 internals. In addition, optional `--allow-natives-syntax` mode exposes V8 internal syntax to evaluated code.

### Required Operational Precautions

1. **Trusted / Controlled Local Use Only**: Only execute scripts you own, control, or have explicitly isolated for local analysis.
2. **OS-Level Isolation**: If you evaluate third-party scripts, run Lensku Runtime inside a disposable, unprivileged container, microVM, or dedicated VM with restricted filesystem, credential, and network access.
3. **Never Expose Unauthenticated Remote Execution**: Do not wrap `runInRuntime()` or `createRuntimeCode()` in an unauthenticated HTTP/RPC endpoint or bind an execution service to `0.0.0.0`.
4. **Keep Real Profiles and Cookies Out of Git**: Real browser profiles and target session configs are ignored by `.gitignore` by design (`profiles/.gitignore`, `targets/.gitignore`). Never commit real session cookies, tokens, or machine fingerprints.

## Reporting a Vulnerability

If you discover a security issue in Lensku Runtime, please report it privately via email rather than opening a public issue:

- **Contact**: `hi@milesqi.com`

Please include reproduction steps, Node.js version, and impact details so we can investigate and address the report promptly.
