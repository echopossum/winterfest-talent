# 07: A Winterfest favicon and home-screen icon

**What to build:** Replace the default Svelte favicon with the white Winterfest roundel on a dark circle, in the restyle's Catppuccin base colour, so it shows on both light and dark tab bars. Add a 180×180 `apple-touch-icon` from the same image.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Where it happens

- `src/lib/assets/favicon.svg` (the Svelte logo), linked in `src/routes/+layout.svelte`.
- Source image: `static/winterfest-roundel-white.png`.

## Acceptance criteria

- [ ] The favicon shows the roundel on a dark circle and is legible at 16px and 32px.
- [ ] A 180×180 apple-touch-icon is linked from the layout.
- [ ] No dependency added (dependency freeze). Generate the images with a tool already available or a one-off script outside the build, and commit the images.
- [ ] The Svelte logo file is removed.
- [ ] Browser check, recorded here: the tab icon on light and dark browser themes.
- [ ] `npm run verify` passes.
