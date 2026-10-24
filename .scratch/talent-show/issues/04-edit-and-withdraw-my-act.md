# 04: Edit and withdraw my Act

**What to build:** A Lead Performer can edit any part of their Act, and withdraw it, from their home page while the Act is Registered and Registration Open is on. Once the Act is Checked In (or Performed), the home page shows it as locked and says changes go through an Admin. After withdrawing, the same account can register a new Act, which gets a new Stage Number. Covers spec stories 22, 24–26 and the "Lead Performer edits" rule.

**Blocked by:** 03 (Register an Act)

**Status:** ready-for-agent

- [x] Edit Act form (same fields and validation as registration, Performers editable) available on the home page only while unlocked
- [x] Withdraw Act command with a confirmation step; sets status Withdrawn and `withdrawn_at`
- [x] Domain rule: the owning account may edit or withdraw only while the Act is Registered and Registration Open is on; otherwise "Act locked" or "Registration closed". Admins are exempt (Admin UI comes in ticket 14).
- [x] Withdraw is Admin-only once the Act is Checked In or later
- [x] Home page shows a locked notice for a Checked In or Performed Act, and the registration form again after the Act is Withdrawn (subject to Registration Open)
- [x] A user can't edit or withdraw another user's Act
- [x] Tests (using factories to create Acts in each state): edit/withdraw allowed while Registered and open; blocked when Checked In, Performed, or Withdrawn; blocked when Registration Open is off; Admin edit and withdraw allowed in every state; re-register after withdrawal gets a new, higher Stage Number and the old one is never reused

## Comments

- Domain: `editAct(actor, db, actId, input)` and `withdrawAct(actor, db, actId)` in `src/lib/server/show/acts.ts`. Owner is limited to Registered + Registration Open (`ownerChangeBlock`, also used by the `getMyAct` remote's `lock` field); Admins may change any Act in any state (ticket 14's Admin UI can call these directly). Non-owners and Staff/Judges get `not_permitted`. Admin withdraw of an already Withdrawn Act is a no-op.
- UI: `RegisterActForm` was renamed `ActForm` and takes a `remote` (register or edit) plus optional `initial`. Edit lives at `/act/edit`; withdraw is a `<details>` confirm on the home page. `edit`/`withdraw` remotes act on the signed-in account's own current Act.
- Test factory `anActInState(status)` creates an Act in any status directly in the DB.
- Not browser-tested (type check, lint and domain tests only).
