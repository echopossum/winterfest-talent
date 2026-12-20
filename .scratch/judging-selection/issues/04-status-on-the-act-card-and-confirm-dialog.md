# 04: Status on the Act card and confirm dialog

**What to build:** On the Judging page, the Act card shows the Act's status in large text above its Act title: "Just Performed", "On Stage" or "Performed". A Judge glancing at their phone can then tell at once which Act this is. The "Submit this Scorecard?" confirm dialog shows the same status and then the Act title, both in large text, above the score table. The Act list, the card and the dialog all take their status words from one shared place. Covers spec decision 6 (Act card and confirm dialog) in `.scratch/judging-selection/spec.md`.

**Blocked by:** 01 (Default to Just Performed and keep the Act on screen)

**Status:** ready-for-agent

- [ ] Status labels ("Just Performed", "On Stage", "Performed") are defined once beside the selection module, with a unit test. The Act list's "(Just Performed)" / "(On Stage)" labels from ticket 01 use them
- [ ] The Act card shows the status in large text above the Act title
- [ ] The confirm dialog shows the status, then the Act title, in large text above the score table
- [ ] The Svelte changes pass the Svelte MCP `svelte-autofixer` cleanly
- [ ] `npm run verify` passes
