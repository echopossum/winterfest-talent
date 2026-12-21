# 07: A Winterfest favicon and home-screen icon

**What to build:** Replace the default Svelte favicon with the white Winterfest roundel on a dark circle, in the restyle's Catppuccin base colour, so it shows on both light and dark tab bars. Add a 180×180 `apple-touch-icon` from the same image.

**Blocked by:** None (can start immediately)

**Status:** resolved

## Where it happens

- `src/lib/assets/favicon.svg` (the Svelte logo), linked in `src/routes/+layout.svelte`.
- Source image: `static/winterfest-roundel-white.png`.

## Acceptance criteria

- [x] The favicon shows the roundel on a dark circle and is legible at 16px and 32px.
- [x] A 180×180 apple-touch-icon is linked from the layout.
- [x] No dependency added (dependency freeze). Generate the images with a tool already available or a one-off script outside the build, and commit the images.
- [x] The Svelte logo file is removed.
- [x] Browser check: not run in a real browser (no light/dark tab bar available to this agent). The 32px icon was inspected as an image: roundel on an opaque #1e1e2e circle, so it reads the same on any tab bar colour. Re-check by eye if wanted.
- [x] `npm run verify` passes.
