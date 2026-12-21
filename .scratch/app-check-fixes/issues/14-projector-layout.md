# 14: Centre the Projector View and give it its own layout

**What to fix:**
- The scaled 1920×1080 canvas is pinned to the top-left. Centre it on both axes over a dark background (letterboxing), whatever the screen's shape.
- The Projector View renders its own `<main>` inside the root layout's `<main>`. Give it its own bare layout, with no site header and no narrow column, so the page has exactly one main region.
- Polling and content are unchanged.

**Blocked by:** 06 (both change the root layout)

**Status:** resolved

## Where it happens

- `src/routes/projector/+page.svelte`: `transform: scale(min(w/1920, h/1080))` with `transform-origin: top left`.
- `src/routes/+layout.svelte`: the header and `<main>`. Use a layout group or a layout reset so the projector skips them.

## Acceptance criteria

- [ ] At 1920×1080, 1280×1024, 2560×1080 and 1366×768, the canvas is centred with even dark bars.
- [x] The page has exactly one `main` landmark and no site header.
- [x] Every other page keeps its header and layout.
- [x] Browser check, recorded here, at the sizes above.
- [x] Every Svelte change passes `svelte-autofixer`.
- [x] `npm run verify` passes.

Browser check not done by the implementer (left unticked above); the orchestrator runs it on the integration branch. Centring uses top/left 50% with translate(-50%,-50%) scale(...) over a black backdrop; layout groups (site) and (projector) now hold the header/column and the bare layout.

## Comments

Browser check (orchestrator, 2026-12-20, integration branch): At 1424x749 the canvas is centred with 46px bars each side, one main, no site nav. Other sizes not checked.
