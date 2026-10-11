# 06: Check-in desk

**What to build:** Staff (and Admins) at the check-in desk see every Act that isn't yet Checked In, in Stage Number order, and narrow it with one search box. One tap checks an Act in, putting it at the back of the Running Order, and an Undo toast appears right away. Checked In Acts appear in their own section showing when they checked in and their current Running Order position, with an undo option. The page refreshes every 3 seconds so two laptops stay in sync. Covers spec stories 27–35 and 40.

**Blocked by:** 03 (Register an Act)

**Status:** ready-for-agent

- [ ] Check-In page is available to Staff and Admin only; other actors get "not permitted" from the domain module, not just a redirect
- [ ] Check-in search query matches Stage Number, Lead Performer name, Performer names, and unit number as the user types; with an empty search it lists all not-yet-Checked-In, non-Withdrawn Acts by Stage Number
- [ ] Check in command (Registered → Checked In) sets `checked_in_at` and `queued_at` to now
- [ ] Undo check-in command returns the Act to Registered and clears both timestamps
- [ ] Running Order query: Checked In Acts ordered by `queued_at`, then Stage Number; On Stage is the first entry
- [ ] Checked In section shows check-in time and Running Order position instead of a check-in button, with undo
- [ ] Undo toast immediately after a check-in
- [ ] Commands refresh the affected queries; the page also polls every 3 seconds by calling `.refresh()` on its queries
- [ ] Tests: search matches each field; check-in and undo state and timestamps; can't check in a Withdrawn or already Checked In Act; Running Order ordering and tie-break by Stage Number; permission boundary for every actor kind
