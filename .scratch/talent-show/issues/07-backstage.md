# 07: Backstage

**What to build:** Staff (and Admins) backstage see the On Stage Act and the next few Acts in the Running Order. They can Mark Performed on the On Stage Act so the next Act moves up, or Send to Back an Act that isn't ready. A short "Recently performed" list lets them Undo a mistaken Mark Performed, which puts the Act back where it was in the queue. The page refreshes every 3 seconds. Covers spec stories 36–40.

**Blocked by:** 06 (Check-in desk)

**Status:** ready-for-agent

- [x] Backstage page and view query available to Staff and Admin only
- [x] Shows the On Stage Act, the next few Acts, and a short Recently performed list (most recent `performed_at` first)
- [x] Mark Performed command: sets status Performed and `performed_at`, removing the Act from the Running Order
- [x] Send to Back command: sets `queued_at` to now; status unchanged
- [x] Undo Performed command: returns the Act to Checked In with its existing `queued_at`, so it returns to its previous position
- [x] Commands refresh the Running Order and Backstage queries; the page polls every 3 seconds
- [x] Tests: Mark Performed advances On Stage; Send to Back moves the Act to the end; Undo Performed restores the previous position; invalid transitions are rejected (for example Mark Performed on a Registered Act); permission boundary for every actor kind

## Comments

- Domain module: `src/lib/server/show/backstage.ts` (`getBackstage`, `markPerformed`, `sendToBack`, `undoPerformed`). Backstage shows On Stage + next 5 + last 5 performed. All three commands require the expected status, else `invalid_act_state` (Mark Performed / Send to Back need Checked In; Undo needs Performed).
- `withPerformers` is now exported from check-in.ts. Page at /staff/backstage polls every 3s.
