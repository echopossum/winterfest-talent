# 08: Projector View

**What to build:** A public, sign-in-free page for the projector shows the Running Order: the On Stage Act large, the next ~10 Acts below it, and a "+N more" line. Each Act appears only as Stage Number, Lead Performer first name and last initial, and Unit (for example `#73 · Jamie R. · Troop 123`). It updates within a few seconds of any check-in or backstage change. Covers spec stories 41–45.

**Blocked by:** 06 (Check-in desk)

**Status:** ready-for-agent

- [x] Projector View route needs no sign-in and works for an anonymous actor
- [x] Projector View rows query returns only Stage Number, first name, last initial, and Unit, with no other fields leaving the server
- [x] Unit is shown as "<Type> <Number>" and omitted for unit type Other
- [x] Layout: On Stage prominent, next ~10, then "+N more" when the queue is longer; readable on a projector
- [x] Sensible empty state when the Running Order is empty
- [x] Polls every 3 seconds
- [x] Tests: rows expose only the permitted fields; ordering matches the Running Order; Unit formatting including Other

## Comments

- `projectorView(actor, db)` (domain, public) returns `{ onStage, next (max 10), more }`; rows are `{ stageNumber, name: "Jamie R.", unit: "Troop 123" | null }`. Route is `/projector`, polling every 3s via `getProjectorView`.
- Backstage (Performed / Send to Back) needs no change here: the view reads the same Checked In ordering (queuedAt, Stage Number) as `listRunningOrder`.
