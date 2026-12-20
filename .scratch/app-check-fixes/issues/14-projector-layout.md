# 14: Centre the Projector View and give it its own layout

**What to fix:**
- The scaled 1920×1080 canvas is pinned to the top-left. Centre it on both axes over a dark background (letterboxing), whatever the screen's shape.
- The Projector View renders its own `<main>` inside the root layout's `<main>`. Give it its own bare layout, with no site header and no narrow column, so the page has exactly one main region.
- Polling and content are unchanged.

**Blocked by:** 06 (both change the root layout)

**Status:** ready-for-agent

## Where it happens

- `src/routes/projector/+page.svelte`: `transform: scale(min(w/1920, h/1080))` with `transform-origin: top left`.
- `src/routes/+layout.svelte`: the header and `<main>`. Use a layout group or a layout reset so the projector skips them.

## Acceptance criteria

- [ ] At 1920×1080, 1280×1024, 2560×1080 and 1366×768, the canvas is centred with even dark bars.
- [ ] The page has exactly one `main` landmark and no site header.
- [ ] Every other page keeps its header and layout.
- [ ] Browser check, recorded here, at the sizes above.
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] `npm run verify` passes.
