# `profile × target` Architecture

Lensku Runtime separates generic Web API emulation code from environment data along **two orthogonal axes**:

| Axis | Represents | Bound To | Examples |
|---|---|---|---|
| **`profile`** (`profiles/<name>/`) | Browser & host environment snapshot | Browser build + hardware + OS settings | `navigator`, `screen`, `window` metrics & descriptors, `CSSStyleDeclaration` lists, `plugins`, `performance.memory`, `webgl`, timezone |
| **`target`** (`targets/<name>/`) | Execution context adapter | Specific test target or local page | `location`, initial `cookie`, `initialDom`, optional postlude stubs |

Optional cross-product data (such as canvas rendering outputs tied to both a drawing script and a specific browser renderer) can be stored under `targets/<target>/derived/<profile>.json`.

---

## Why Separate `profile` from `target`?

Combining browser environment facts with target configs into a single folder causes silent drift:

- Adding a second local test target duplicates the entire browser profile.
- Changing display scaling, switching monitors, or upgrading Chromium changes `screen`, `devicePixelRatio`, `window` own-property lists, and `jsHeapSizeLimit`. Updating only one copy leaves other targets silently out of sync.

Separating the two axes means one profile per browser setup can be reused across any number of targets and re-captured in one command.

---

## Loading Order

```text
1. Core runtime helpers (memory, safefunction, proxy)
2. Profile prelude       (navigatorData, screenData, windowMetrics, computedStyle, plugins, webgl, descriptors)
3. Target prelude        (locationData, cookie, custom memory overrides — overrides profile defaults)
4. Runtime overrides     (inline config.locationData / config.cookie / config.initialDom)
5. Generic Web API stubs (DOM, BOM, Events, Canvas, URL, Worker, Timers, XPath, InitialDom)
6. Alignment & finalize  (WindowFlags, SealNames, WindowAlign, FnArity, ZFinalize, NativeShape)
7. Target postlude stubs (targets/<name>/stubs/*.js — loaded last so target hooks can customize behavior)
```

---

## Three Engineering Practices

### 1. Keep Real Data Out of Git

Both `profiles/.gitignore` and `targets/.gitignore` ignore real profiles and `target.json` files by default, tracking only `_example/` and `*.example.json`. Real browser snapshots and session cookies are machine/session-specific and easily regenerated locally.

### 2. Capture Profiles Directly — Do Not Hand-Craft Them

Always capture real profiles from a live browser via CDP:

```bash
chrome --remote-debugging-port=9222
node tools/capture.js my-chrome
```

Hand-written profiles frequently miss subtle invariants such as `window` own-property counts, `CSSStyleDeclaration` key lists, `Navigator.prototype` descriptor sets, or memory-derived `jsHeapSizeLimit`.

### 3. Verify Before Running Parity Checks

```bash
node tools/verify.js my-chrome
# Exit code 0: no drift
# Exit code 1: prints stored vs live diffs
```

### Optional `provenance` Metadata

`manifest.json` includes an opaque `provenance` field (`null` by default). External browser managers can pass `--provenance '{"source":"...","id":"...","hash":"sha256:..."}'` during `capture.js` and verify it via `verify.js --provenance-hash <hash>` to detect configuration changes even when individual probe fields look similar.

### Optional `requires.nodeFlags`

If a profile explicitly requires `--allow-natives-syntax` (for `document.all` `[[IsHTMLDDA]]` emulation via `%GetUndetectable()`), declare it in `profiles/<name>/manifest.json`:

```json
{
  "requires": {
    "nodeFlags": ["--allow-natives-syntax"]
  }
}
```

The loader validates `process.execArgv` upfront and raises a clear error if a required Node flag is missing.
