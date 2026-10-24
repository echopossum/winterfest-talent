# 09: Admin: users and roles

**What to build:** An Admin sees every user in the system and can give an account the Staff, Judge, or Admin role, or remove its role. Giving a role to an account that owns an active Act shows a warning the Admin can override. The last Admin can't remove their own Admin role. Covers spec stories 63–65 and 68 (role half), plus the "Roles" rules.

**Blocked by:** 03 (Register an Act)

**Status:** ready-for-agent

- [x] Admin-only Users page listing every account with name, email, role, and whether it owns an active Act
- [x] Set role command: Staff, Judge, Admin, or none; at most one role per account; only Admins may change roles
- [x] When the target owns a non-Withdrawn Act, the domain module returns a warning; the Admin can confirm and override
- [x] Removing the Admin role from the last Admin is rejected with "last Admin"
- [x] Tests: each role change; warning returned and override honored; last-Admin protection; non-Admin actors can't change roles

## Comments

- `setUserRole(actor, db, {userId, role, confirm?})` returns `{status:"changed"}` or `{status:"warning", message}` (nothing changed until re-called with `confirm: true`). `listUsers` gives `hasActiveAct`. Remote functions in `src/lib/remote/users.remote.ts`; page at `/admin/users`.
- Withdrawing an Act is not built yet; tests set `acts.status` directly.
