# AI Mistakes Log

> **Purpose**: Track AI assistant mistakes and learnings so they are not repeated across sessions.
> **Last Updated**: May 2026

When an AI assistant makes a mistake during a session, document it here so future sessions can avoid the same error.

---

## Format

```
### [Short description of mistake]
**Date**: YYYY-MM-DD
**Impact**: low | medium | high
**What happened**: Brief description of the error
**Root cause**: Why it happened
**Prevention**: What to do differently next time
```

---

## Entries

### Ran multiple validation tiers without pausing for direction
**Date**: 2026-04-29
**Impact**: medium
**What happened**: During a "double-check the branch" sweep with explicit per-tier pause-and-confirm rules from the user, ran four sub-tiers back-to-back, fixed drift inline, committed and pushed — all without surfacing decision points. The user couldn't redirect any of them.
**Root cause**: Treated "the work" as the unit of progress instead of "the decision". Trigger framework in CLAUDE.md mandates pausing after each pass for `fix`/`skip`/`stop`; ignored that for the validation pass framing.
**Prevention**: One trigger / phase item / sub-tier per turn. Report findings, then stop. Do not auto-advance even when a phase has no findings — the user's response is the gate, not the absence of findings. Push to remote requires explicit authorization scoped to the change being pushed.

### Tried to widen an exception to preserve custom code
**Date**: 2026-04-29
**Impact**: medium
**What happened**: Audit (B2) found hardcoded colors in DebugPill.svelte that violated the branch's "themes are the brand, no custom colours" rule. Proposed three options including (c) "widen the documented exception to cover the rgba shadows too." User pushback was sharp ("are you seriously telling me it's better to widen an exception specifically around keeping custom code instead of using framework tokens?").
**Root cause**: Defaulted to the path of least change instead of evaluating against the branch's actual stated rule. Failed to ask: "is the custom code even needed?" — which it wasn't.
**Prevention**: When a finding violates a stated project rule, fix the violation, don't expand the rule's exception list. Always ask "is the custom shit even needed?" before defending it.

### Grep scoped to one extension misses the same problem in other file types
**Date**: 2026-04-29
**Impact**: low
**What happened**: B2 audit grep targeted `*.svelte` only. Reported PASS clean. B5's reading of `app.html` then surfaced 6 hardcoded colors there, plus a re-grep of `app.css` print block found 6 more. Same problem class, different file types.
**Root cause**: Picked the dominant file type for the codebase but treated the audit as exhaustive.
**Prevention**: For "no X anywhere" audits, grep across all relevant file extensions in one pass: `*.svelte` + `*.ts` + `*.css` + `*.html` + config files. State the file types covered in the audit report.

### `pnpm build` green ≠ SSR works; check actual route HTTP response
**Date**: 2026-04-29
**Impact**: high
**What happened**: Tier 2.x mechanical checks (build, lint, manifest) all passed. Tier 3.5 (SSR shape — curl every route in production preview) caught all 9 routes returning 500 with `ReferenceError: window is not defined` in `UpdateBanner.svelte` onDestroy.
**Root cause**: `adapter-static` builds a SPA fallback (`/200.html`) that doesn't fully render every route at build time, so SSR execution bugs slip through `pnpm build`. Svelte's `onDestroy` runs during SSR — without a `typeof window` guard, `window.__pwa.setUpdateBannerCallback(null)` throws on the server.
**Prevention**: For Svelte components that touch `window`/`document` in any lifecycle hook (especially `onDestroy`), always guard with `typeof window === 'undefined' && return`. The footgun: `onMount` is client-only, but `onDestroy` IS called during SSR. Validate by curling actual production routes, not just by checking that the build script exits 0.

### Svelte 4 `$:` tracks lexical reads at the top level only — not closures
**Date**: 2026-04-29
**Impact**: high
**What happened**: Chart components used `$: options = makeOptions(themeKey);` where `makeOptions` read prop data via closure, so data changes never recomputed `options`.
**Root cause**: Svelte 4 tracked dependencies lexically, and no one caught it because the workflow always involved a theme toggle or reload.
**Prevention**: The app is on Svelte 5 runes, where `$derived` tracks every value read at runtime, including inside called functions. Don't write `$:` blocks. A store used only as a recompute trigger must still be read — `makeOptions($themeRev, …)`.

### z-index on a positioned ancestor flattens descendants' effective stacking
**Date**: 2026-05-02
**Impact**: high
**What happened**: Burger menu items "did nothing" when tapped — they always just closed the menu. The cause: the header had `sticky top-0 z-20`, which establishes a stacking context. The DaisyUI `.dropdown-content` panel inside it carries its own `z-999` but that z-index is local to the header's stacking context — globally the entire header (panel included) stacked at z-20. The click-outside backdrop at z-40 sat on top of the panel; taps on menu items hit the backdrop and ran `closeMenu()` instead of the menu item handler. Comments in the layout AND in `UpdateBanner.svelte` documented the wrong mental model ("the panel sits at z-50" / "z-40 is below dropdown-content z-999"), so a previous review had already missed this.
**Root cause**: Treating `z-index` as a single global ordering instead of a tree of nested stacking contexts. A positioned ancestor with z-index caps the effective z-index of every descendant globally, regardless of the descendant's own z-index value. DaisyUI's `z-999` on `.dropdown-content` is meaningful WITHIN its parent context only.
**Prevention**: When a descendant element is "supposed to be on top" but isn't, check the chain of positioned ancestors with their own z-index BEFORE adjusting the descendant's z-index. The fix is usually at the ancestor (raise the stacking context root above whatever it's losing to), not the descendant. For overlay layouts: backdrop + panel must share a stacking context, OR the panel's stacking context root must outrank the backdrop globally.

### Patched two layers before diagnosing the actual cause of a "freeze"
**Date**: 2026-05-02
**Impact**: medium
**What happened**: User reported "tapping the dbg pill freezes the whole tab on mobile web." First commit replaced a suspicious reactive `$: { tick().then(...) }` auto-scroll with `afterUpdate` (defensive, removes an eslint-disable suppression but doesn't change runtime behaviour materially). Second commit added a `safeStringifyDetails` try/catch (defensive against a circular-ref render-loop hypothesis). Neither was the cause. User pushed back: "fix all properly. no shortcuts." Third commit found the actual cause — rendering 200 dynamically-styled log entries forced a multi-second layout pass via the `scrollHeight` read on a touch device — and fixed it by capping the rendered list to 50.
**Root cause**: For "freeze" reports I jumped to JS-level patterns (reactive loops, throwing renders) before considering raw render volume. The pill's render path was 200 entries × ~7 DOM nodes × dynamic `color-mix()` styles + a layout-forcing measurement; that was always going to be slow on a phone, regardless of the reactive scaffolding.
**Prevention**: When a UI freezes on a single user action, profile DOM weight and layout cost FIRST. Count: how many elements does this render mount? How dynamic are their styles? Does the render trigger a synchronous layout-forcing read (`scrollHeight`, `getBoundingClientRect`, `offsetTop`)? Defensive patches against speculative JS-level bugs are wasted commits if the real cost is render volume. For production debug surfaces specifically: cap rendered lists to a small N regardless of buffer size; the buffer can be larger for export/copy.

### Svelte 4 template-expression parser rejects inline `as` casts
**Date**: 2026-04-29
**Impact**: medium
**What happened**: Template attributes with `as Type | OtherType` and `as unknown as Fn` casts failed svelte-check and lint under Svelte 4.
**Root cause**: Svelte 4's template parser accepted only a subset of TypeScript.
**Prevention**: Svelte 5 parses TypeScript in templates when the component has `lang="ts"`. Still keep non-trivial casts in the script block, as a plain function or `$derived`, for readability.

### Svelte 5 `value={…}` rewrites a number input while the user types
**Date**: 2026-12-25
**Impact**: high
**What happened**: The Svelte 5 migration passed build, check and the existing E2E suite, but typing into model inputs lost text ("-0.5" became "0.5").
**Root cause**: The E2E tests and the parity comparison used `fill()`, which sets the whole value at once and never produces partial input.
**Prevention**: Verify input changes with per-key typing (`pressSequentially`), including edits in the middle of a number. Don't bind `{value}` on a number input whose handler parses it — see `syncNumber` in `InputField.svelte`.
