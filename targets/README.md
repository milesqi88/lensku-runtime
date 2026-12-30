# `targets/` — Target Context Adapters

A **target** stores target-specific runtime parameters (`location`, initial `cookie`, optional `memory` values, and postlude `stubs/*.js`). Browser environment metrics belong in `profiles/`, not here.

```text
targets/<name>/
  target.json          Local config (gitignored; may contain session cookies)
  target.example.json  Tracked structural template
  stubs/*.js           Optional target-specific postlude stubs
```

See [`docs/profiles-and-targets.md`](../docs/profiles-and-targets.md).
