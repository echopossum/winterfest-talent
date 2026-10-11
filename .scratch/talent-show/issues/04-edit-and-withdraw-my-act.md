# 04: Edit and withdraw my Act

**What to build:** A Lead Performer can edit any part of their Act, and withdraw it, from their home page while the Act is Registered and Registration Open is on. Once the Act is Checked In (or Performed), the home page shows it as locked and says changes go through an Admin. After withdrawing, the same account can register a new Act, which gets a new Stage Number. Covers spec stories 22, 24–26 and the "Lead Performer edits" rule.

**Blocked by:** 03 (Register an Act)

**Status:** ready-for-agent

- [ ] Edit Act form (same fields and validation as registration, Performers editable) available on the home page only while unlocked
- [ ] Withdraw Act command with a confirmation step; sets status Withdrawn and `withdrawn_at`
- [ ] Domain rule: the owning account may edit or withdraw only while the Act is Registered and Registration Open is on; otherwise "Act locked" or "Registration closed". Admins are exempt (Admin UI comes in ticket 14).
- [ ] Withdraw is Admin-only once the Act is Checked In or later
- [ ] Home page shows a locked notice for a Checked In or Performed Act, and the registration form again after the Act is Withdrawn (subject to Registration Open)
- [ ] A user can't edit or withdraw another user's Act
- [ ] Tests (using factories to create Acts in each state): edit/withdraw allowed while Registered and open; blocked when Checked In, Performed, or Withdrawn; blocked when Registration Open is off; Admin edit and withdraw allowed in every state; re-register after withdrawal gets a new, higher Stage Number and the old one is never reused
