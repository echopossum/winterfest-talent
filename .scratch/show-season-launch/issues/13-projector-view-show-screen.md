# 13: Projector View show screen

**What to build:** The Projector View becomes the show-quality screen in the approved mockup ("Projector View mockup", claude.ai artifact `MJAuC4QUyWqsZP8n9NbuqP`). It has a header with the roundel, "WINTERFEST TALENT SHOW", "RUNNING ORDER" and a pulsing LIVE marker, a very large On Stage card, the next three Acts with the first marked ON DECK, and "+N more checked in". It shows an empty state when no Acts are waiting, and runs light snowfall with smooth transitions when the On Stage Act changes. While Registration Open is on, a side panel invites walk-up Acts to register, with a QR code and the site address. See spec step 3, "Projector View", and user stories 59–67.

**Blocked by:** 08 (Restyle foundation).

**Status:** resolved

- [x] The Projector View data gains a registration-open flag and the public registration URL, and returns at most 3 Up Next Acts with the correct "more" count
- [x] Each Act still carries only Stage Number, first name with last initial, and Unit
- [x] Show module tests cover the flag following the setting, the 3-Act limit and "more" count, and the permitted fields
- [x] The QR code is rendered as SVG from the public URL
- [ ] The screen matches the mockup's layout at 1920×1080: header, On Stage card with the roundel-blue gradient border and soft glow, Up Next cards with the ON DECK badge in Catppuccin Yellow, "+N more checked in", and the empty state
- [x] The invitation panel ("WANT TO PERFORM? Walk-up Acts welcome tonight. Scan to register.", QR code, address in text) shows only while Registration Open is on
- [x] When the On Stage Act changes, the card fades up and Up Next slides up; snowfall runs in the background; all motion stops under `prefers-reduced-motion`
- [x] The view still polls every 3 seconds and needs no sign-in
- [x] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`

## Comments

The screen is built from the mockup (scaled from a fixed 1920x1080 layout), but I did not render it in a browser, so the layout-match criterion is unticked pending a visual check. The QR code uses the new `uqr` dependency. `projectorView` now takes the public URL (BETTER_AUTH_URL, passed in by the remote function) as a third argument; the registration URL is the site root.
