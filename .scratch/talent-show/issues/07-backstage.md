# 07: Backstage

**What to build:** Staff (and Admins) backstage see the On Stage Act and the next few Acts in the Running Order. They can Mark Performed on the On Stage Act so the next Act moves up, or Send to Back an Act that isn't ready. A short "Recently performed" list lets them Undo a mistaken Mark Performed, which puts the Act back where it was in the queue. The page refreshes every 3 seconds. Covers spec stories 36–40.

**Blocked by:** 06 (Check-in desk)

**Status:** ready-for-agent

- [ ] Backstage page and view query available to Staff and Admin only
- [ ] Shows the On Stage Act, the next few Acts, and a short Recently performed list (most recent `performed_at` first)
- [ ] Mark Performed command: sets status Performed and `performed_at`, removing the Act from the Running Order
- [ ] Send to Back command: sets `queued_at` to now; status unchanged
- [ ] Undo Performed command: returns the Act to Checked In with its existing `queued_at`, so it returns to its previous position
- [ ] Commands refresh the Running Order and Backstage queries; the page polls every 3 seconds
- [ ] Tests: Mark Performed advances On Stage; Send to Back moves the Act to the end; Undo Performed restores the previous position; invalid transitions are rejected (for example Mark Performed on a Registered Act); permission boundary for every actor kind
