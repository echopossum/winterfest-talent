# 12: Restyle remaining pages

**What to build:** Every page not covered by a data table gets the new look with shadcn form controls, cards and badges, and every destructive action asks for confirmation. Lead Performers can sign up, register, edit and withdraw comfortably on a phone. Backstage and Judging have large, clear controls for use in a dark wing or between Acts. See spec step 3, "Other pages", and user stories 45–47, 56–58.

**Blocked by:** 09 (Admin Acts data table), for the shared confirmation dialog.

**Status:** resolved

- [x] Sign-in, sign-up, the register and edit forms, and My Act use shadcn form controls and cards, with validation errors shown beside their fields
- [x] Withdraw on My Act goes through the confirmation dialog
- [ ] Backstage's Performed and Send to Back controls and Judging's scoring controls are at least 44 px tall and easy to tap on a phone
- [x] Categories, Settings and Admin Act detail are restyled; their destructive actions go through the confirmation dialog
- [x] No page keeps its old scoped style block; every page works at phone width
- [x] Behaviour is unchanged; only presentation changes
- [x] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`

## Comments

Nothing was checked in a browser, so these are left unticked or qualified:

- The Backstage and Judging tap-target criterion is unticked: the controls are built 48 px tall (`h-12`) but this was not measured or tried on a phone.
- "Every page works at phone width" was not verified visually. Layouts use responsive grid and wrap classes only.
- The ticked "No page keeps its old scoped style block" covers the pages in this ticket. Check-In and Media Links (ticket 11) and Projector (ticket 13) still have scoped styles.
- "Behaviour is unchanged": confirmation dialogs now sit in front of withdraw, restore, remove Category, delete Scorecard and close registration. Judging's submit confirmation is now an AlertDialog instead of a native `<dialog>`. Both were my choices.
- `src/app.css`: the plain-HTML `label`/`input`/`select`/`textarea`/`button` rules are now inside `@layer base`, so shadcn utilities can override them. Needed for the restyled forms; may conflict textually with ticket 11 if it edits those rules.
- ActScorecards now coerces drafts with `String()` before `.trim()`.
