# 11: Admin: Categories

**What to build:** A fresh deployment comes with last year's Categories already set up. An Admin can add, rename, reorder, set the maximum of, mark as Bonus, and remove Categories from a Categories page. Covers spec stories 70–71. Categories Locked comes in ticket 12, once Scorecards exist.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [ ] Categories schema: name, maximum score, Bonus flag, position
- [ ] Seeded on first run: Originality/Creativity, Entertainment Value, Audience Appeal, Skill Level, Aesthetic Appeal (each 0–10), and Judge's Choice (0–5, Bonus)
- [ ] Admin-only Categories page with create, update (name, maximum, Bonus), reorder, and delete
- [ ] Categories query returns Categories in position order with a locked flag (always false until ticket 12)
- [ ] Validation: non-empty name, whole-number maximum of at least 1
- [ ] Tests: seed contents; each operation; validation; non-Admins rejected
