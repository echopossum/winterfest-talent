# 09: Admin: users and roles

**What to build:** An Admin sees every user in the system and can give an account the Staff, Judge, or Admin role, or remove its role. Giving a role to an account that owns an active Act shows a warning the Admin can override. The last Admin can't remove their own Admin role. Covers spec stories 63–65 and 68 (role half), plus the "Roles" rules.

**Blocked by:** 03 (Register an Act)

**Status:** ready-for-agent

- [ ] Admin-only Users page listing every account with name, email, role, and whether it owns an active Act
- [ ] Set role command: Staff, Judge, Admin, or none; at most one role per account; only Admins may change roles
- [ ] When the target owns a non-Withdrawn Act, the domain module returns a warning; the Admin can confirm and override
- [ ] Removing the Admin role from the last Admin is rejected with "last Admin"
- [ ] Tests: each role change; warning returned and override honored; last-Admin protection; non-Admin actors can't change roles
