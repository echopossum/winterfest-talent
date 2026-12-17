# 13: Projector View show screen

**What to build:** The Projector View becomes the show-quality screen in the approved mockup ("Projector View mockup", claude.ai artifact `MJAuC4QUyWqsZP8n9NbuqP`). It has a header with the roundel, "WINTERFEST TALENT SHOW", "RUNNING ORDER" and a pulsing LIVE marker, a very large On Stage card, the next three Acts with the first marked ON DECK, and "+N more checked in". It shows an empty state when no Acts are waiting, and runs light snowfall with smooth transitions when the On Stage Act changes. While Registration Open is on, a side panel invites walk-up Acts to register, with a QR code and the site address. See spec step 3, "Projector View", and user stories 59–67.

**Blocked by:** 08 (Restyle foundation).

**Status:** ready-for-agent

- [ ] The Projector View data gains a registration-open flag and the public registration URL, and returns at most 3 Up Next Acts with the correct "more" count
- [ ] Each Act still carries only Stage Number, first name with last initial, and Unit
- [ ] Show module tests cover the flag following the setting, the 3-Act limit and "more" count, and the permitted fields
- [ ] The QR code is rendered as SVG from the public URL
- [ ] The screen matches the mockup's layout at 1920×1080: header, On Stage card with the roundel-blue gradient border and soft glow, Up Next cards with the ON DECK badge in Catppuccin Yellow, "+N more checked in", and the empty state
- [ ] The invitation panel ("WANT TO PERFORM? Walk-up Acts welcome tonight. Scan to register.", QR code, address in text) shows only while Registration Open is on
- [ ] When the On Stage Act changes, the card fades up and Up Next slides up; snowfall runs in the background; all motion stops under `prefers-reduced-motion`
- [ ] The view still polls every 3 seconds and needs no sign-in
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`
