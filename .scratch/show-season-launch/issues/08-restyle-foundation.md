# 08: Restyle foundation

**What to build:** The app gets its new look: a dark-only theme built from Catppuccin Mocha and the Winterfest roundel's colors, self-hosted Montserrat, and a site header carrying the official white roundel. Tailwind CSS v4 and shadcn-svelte are set up so later tickets can restyle pages with shared components. The layout and the Staff and Admin home pages are restyled to show the theme working end to end. See spec step 3 (Foundation, Theme, Typography, Logo) and user stories 45–47.

**Blocked by:** 03 (Media Links page and CSV replace Audio Tracks).

**Status:** ready-for-agent

- [ ] Tailwind CSS v4 and shadcn-svelte (bits-ui) are installed, with generated components in the app's component library
- [ ] shadcn's theme variables follow the spec's color table, dark only, with no light mode or toggle; text meets 4.5:1 contrast
- [ ] Montserrat is self-hosted (no runtime Google Fonts); headings are ExtraBold, in capitals, with wide letter-spacing
- [ ] The site header shows the white Winterfest roundel (the static asset `winterfest-roundel-white.png`) and no other BSA or Venturing marks
- [ ] The layout, Staff home and Admin home use the theme and shared components instead of scoped styles, and work at phone width
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`

Note: `winterfest-roundel-white.png` is a placeholder traced from the color roundel. The show's team will later replace it with the official white file under the same name, so reference that one asset and nothing else.
