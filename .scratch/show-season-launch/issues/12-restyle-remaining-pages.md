# 12: Restyle remaining pages

**What to build:** Every page not covered by a data table gets the new look with shadcn form controls, cards and badges, and every destructive action asks for confirmation. Lead Performers can sign up, register, edit and withdraw comfortably on a phone. Backstage and Judging have large, clear controls for use in a dark wing or between Acts. See spec step 3, "Other pages", and user stories 45–47, 56–58.

**Blocked by:** 09 (Admin Acts data table), for the shared confirmation dialog.

**Status:** ready-for-agent

- [ ] Sign-in, sign-up, the register and edit forms, and My Act use shadcn form controls and cards, with validation errors shown beside their fields
- [ ] Withdraw on My Act goes through the confirmation dialog
- [ ] Backstage's Performed and Send to Back controls and Judging's scoring controls are at least 44 px tall and easy to tap on a phone
- [ ] Categories, Settings and Admin Act detail are restyled; their destructive actions go through the confirmation dialog
- [ ] No page keeps its old scoped style block; every page works at phone width
- [ ] Behaviour is unchanged; only presentation changes
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`
