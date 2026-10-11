# 10: Admin: create, reset, and delete accounts

**What to build:** From the Users page an Admin can create an account directly (name, email, temporary password, optional role) for a substitute who turns up on the day, reset a user's password to a temporary one, and delete a user's account. Deleting an account withdraws any Act it owns and detaches it, so the Stage Number stays reserved. The last Admin can't be deleted. Covers spec stories 4, 6, 66, 67, and 68 (delete half).

**Blocked by:** 09 (Admin: users and roles), 04 (Edit and withdraw my Act)

**Status:** ready-for-agent

- [ ] Create account form (Admin only): name, email, temporary password, optional role; runs server-side through Better Auth's server API or password utilities, invoked from the domain module so the role rules apply
- [ ] Reset password form (Admin only) sets a temporary password the Admin hands to the user
- [ ] Delete account command (Admin only) with confirmation: withdraws the owned Act, clears its owner, and keeps the Act and its Stage Number
- [ ] Deleting the last Admin is rejected with "last Admin"
- [ ] No Better Auth admin-plugin HTTP endpoints are exposed
- [ ] Tests: created account can sign in with the temporary password and holds the chosen role; reset password works; deletion withdraws and detaches the Act and the Stage Number isn't reused; last-Admin deletion blocked; non-Admins rejected
