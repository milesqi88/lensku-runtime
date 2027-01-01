# Lensku Runtime Documentation

Welcome to the technical documentation for **Lensku Runtime** (`milesqi88/lensku-runtime`, Apache License 2.0) — a zero-dependency Node.js (`>= 21`) browser environment emulation and local script parity testing runtime built around an orthogonal `profile × target` architecture over `node:vm`.

---

## Deep Technical Guides (EN & 中文)

| Topic | English (Canonical) | 简体中文 | Scope |
|---|---|---|---|
| **Architecture & Design** | [`architecture.md`](architecture.md) | [`architecture.zh-CN.md`](architecture.zh-CN.md) | Pragmatic engineering motivation, zero-dependency design, `profile × target` decoupling, 7-stage bootstrap & alignment pipeline, `runner.js` exception context retention, `ZFinalize` symbol hiding, and `node:vm` security boundaries |
| **Web IDL Parity & Proxy Tracing** | [`webidl-parity-and-tracing.md`](webidl-parity-and-tracing.md) | [`webidl-parity-and-tracing.zh-CN.md`](webidl-parity-and-tracing.zh-CN.md) | Complete inventory of implemented Web IDL / DOM / BOM / CSSOM / Async stubs, `safefunction` & `NativeShape` invariants, `document.all` `[[IsHTMLDDA]]` fallback, Proxy missing-API tracing & config switches, and explicit Wave 1 non-goals |
| **CLI, Programmatic API & CDP Guide** | [`cli-api-and-cdp.md`](cli-api-and-cdp.md) | [`cli-api-and-cdp.zh-CN.md`](cli-api-and-cdp.zh-CN.md) | Complete zero-dependency CLI (`bin/lensku-runtime.js`) reference & `--json` schemas, `index.js` programmatic API, zero-dependency CDP capture/verify workflow (`tools/capture.js`, `tools/verify.js`), `provenance` drift checks, and troubleshooting |

---

## AI Agent Reference (Single-File)

- [`ai-reference.md`](ai-reference.md) — High-density, zero-fluff English reference designed for LLMs and AI coding agents (published at `https://lensku.com/llms/runtime.txt`): capability & security boundaries, symptom → CLI/config decision table, compact Web IDL matrix, exact CLI & `index.js` contracts, and the standard Agent parity debugging loop.

---

## Focused Concept Guides

- [`profiles-and-targets.md`](profiles-and-targets.md) — Concise overview of the `profile × target` data model, loading order, `provenance` metadata, and `manifest.requires.nodeFlags`.

---

## Repository Policies & Agent Contracts

- [`README.md`](../README.md) · [`README.zh-CN.md`](../README.zh-CN.md) — Project overview and 1-click AI Agent quick start.
- [`AGENTS.md`](../AGENTS.md) · [`llms.txt`](../llms.txt) · [`skills/lensku-runtime/SKILL.md`](../skills/lensku-runtime/SKILL.md) — Agent entry points and installable Agent Skill.
- [`SECURITY.md`](../SECURITY.md) — `node:vm` isolation boundary and vulnerability disclosure (`hi@milesqi.com`).
- [`LICENSE`](../LICENSE) · [`NOTICE`](../NOTICE) · [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) — Apache-2.0 open-source license, trademark notice, and zero-dependency platform notices.
