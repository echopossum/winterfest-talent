# 14: Admin: Acts

**What to build:** An Admin sees every Act in any state (Registered, Checked In, Performed, Withdrawn) with search, and can edit any Act at any time, replace or remove its Audio Track, withdraw it, or restore a Withdrawn Act to Registered with its original Stage Number. Covers spec stories 58–62 and the "Restoring" rule.

**Blocked by:** 05 (Audio Track on my Act)

**Status:** ready-for-agent

- [ ] Admin-only Acts page listing all Acts with Stage Number, Lead Performer, Unit, Council, state, and Audio Track presence, plus a search box
- [ ] Admin can open any Act and edit all fields, including after check-in, reusing the Act edit form
- [ ] Admin can replace or remove any Act's Audio Track in any state
- [ ] Admin can withdraw an Act in any state
- [ ] Restore command returns a Withdrawn Act to Registered with its original Stage Number; fails if the owning account already has another non-Withdrawn Act
- [ ] The Act detail view leaves room for the Scorecards section (ticket 15)
- [ ] Tests: the Admin Act list includes every state and search works; Admin edit in every state; restore succeeds and keeps the Stage Number; restore conflict is rejected; non-Admins rejected
