# 08: Projector View

**What to build:** A public, sign-in-free page for the projector shows the Running Order: the On Stage Act large, the next ~10 Acts below it, and a "+N more" line. Each Act appears only as Stage Number, Lead Performer first name and last initial, and Unit (for example `#73 · Jamie R. · Troop 123`). It updates within a few seconds of any check-in or backstage change. Covers spec stories 41–45.

**Blocked by:** 06 (Check-in desk)

**Status:** ready-for-agent

- [ ] Projector View route needs no sign-in and works for an anonymous actor
- [ ] Projector View rows query returns only Stage Number, first name, last initial, and Unit, with no other fields leaving the server
- [ ] Unit is shown as "<Type> <Number>" and omitted for unit type Other
- [ ] Layout: On Stage prominent, next ~10, then "+N more" when the queue is longer; readable on a projector
- [ ] Sensible empty state when the Running Order is empty
- [ ] Polls every 3 seconds
- [ ] Tests: rows expose only the permitted fields; ordering matches the Running Order; Unit formatting including Other
