# 10: Admin: create, reset, and delete accounts

**What to build:** From the Users page an Admin can create an account directly (name, email, temporary password, optional role) for a substitute who turns up on the day, reset a user's password to a temporary one, and delete a user's account. Deleting an account withdraws any Act it owns and detaches it, so the Stage Number stays reserved. The last Admin can't be deleted. Covers spec stories 4, 6, 66, 67, and 68 (delete half).

**Blocked by:** 09 (Admin: users and roles), 04 (Edit and withdraw my Act)

**Status:** ready-for-agent

- [x] Create account form (Admin only): name, email, temporary password, optional role; runs server-side through Better Auth's server API or password utilities, invoked from the domain module so the role rules apply
- [x] Reset password form (Admin only) sets a temporary password the Admin hands to the user
- [x] Delete account command (Admin only) with confirmation: withdraws the owned Act, clears its owner, and keeps the Act and its Stage Number
- [x] Deleting the last Admin is rejected with "last Admin"
- [x] No Better Auth admin-plugin HTTP endpoints are exposed
- [x] Tests: created account can sign in with the temporary password and holds the chosen role; reset password works; deletion withdraws and detaches the Act and the Stage Number isn't reused; last-Admin deletion blocked; non-Admins rejected

## Comments

- Domain ops in `show/users.ts`: `createAccount`, `resetPassword`, `deleteAccount`. Accounts are created by inserting `user` + credential `account` rows with `hashPassword` from `better-auth/crypto` (no auth instance, no HTTP endpoints; admin plugin still not installed). Reset also deletes the user's sessions.
- `deleteAccount` withdraws every Act the owner has (keeping an existing `withdrawnAt`), nulls `ownerId`, then deletes the user (sessions/accounts cascade). Stage Numbers are never reused because the Act row stays.
- Min temporary password length is 8 (matches Better Auth default). Users page uses `prompt`/`confirm` for reset and delete.
- Review fix: `deleteAccount` now refuses (validation failure) an account that has Scorecards, either as the Judge or as the Admin who entered one on a Judge's behalf, until an Admin deletes those Scorecards. The spec was silent on account deletion; this mirrors the Judge-role-removal rule. `scorecards.judge_id` and `entered_by_id` are `ON DELETE restrict` (migration 0005) as a backstop.
