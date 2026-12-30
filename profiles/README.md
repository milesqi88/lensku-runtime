# `profiles/` — Browser Environment Profiles

A **profile** captures a browser build + host/OS environment snapshot (`navigator`, `screen`, `window`, `computed-style`, `plugins`, `perf-memory`, `webgl`).

```bash
node tools/capture.js <profile-name>   # Capture from a live Chromium/Chrome CDP endpoint
node tools/verify.js  <profile-name>   # Verify stored snapshot against live browser
```

- Real profiles are ignored by `profiles/.gitignore` so machine-specific data never enters Git.
- `profiles/_example/` is a **synthetic structural example** used by local smoke tests and `examples/local-verify/`.

See [`docs/profiles-and-targets.md`](../docs/profiles-and-targets.md).
