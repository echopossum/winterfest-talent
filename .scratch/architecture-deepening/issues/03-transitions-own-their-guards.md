# 03: The transitions table owns its Scorecard guards

**What to build:** Each row in the Act transitions table declares its own Scorecard guard: whose Scorecards it checks ("this Act" or "the On Stage Act"), the refusal message, and the states it applies from where that matters. One planner call returns either the change to write or a refusal. `moveAct` loads only the fact the row declares, then applies the planner's result. Nothing visible changes. Spec: `.scratch/architecture-deepening/spec.md`, section "The transitions table owns its guards". ADR 0004 still holds: `moveAct` stays the only writer of Act status, and its lock and transaction are unchanged.

**Blocked by:** 01 (the stage)

**Status:** ready-for-agent

- [ ] Guards are declared on the rows:
  - undo check-in and Send to Back check this Act's Scorecards;
  - withdraw checks this Act's Scorecards, from Registered or Checked In only;
  - undo Performed checks the On Stage Act's Scorecards, counting only an On Stage Act other than the one being moved.
- [ ] The planner takes the move, the Act (status and performed time), the time and the Scorecard facts. It returns either a change (possibly empty for a no-op) or a refusal message.
- [ ] The separate refusal switch, the always-present facts shape and the hard-coded list of guarded moves in the lifecycle are removed.
- [ ] `moveAct` loads only the declared fact, taking the On Stage Act from the stage read inside its transaction. Unguarded moves do no Scorecard reads.
- [ ] Every refusal still surfaces as `invalid_act_state` with exactly today's wording, for both wrong-state and Scorecard refusals.
- [ ] The pure planner tests (prior art: the existing transitions table tests) cover every refusal given facts:
  - each wrong-state refusal;
  - each guard refusing and allowing;
  - undo Performed with no On Stage Act, and with the moved Act itself On Stage;
  - withdraw from Performed with Scorecards allowed;
  - withdraw of a Withdrawn Act as a no-op;
  - only guarded moves asking for facts.
- [ ] The existing lifecycle tests pass unchanged.
- [ ] `npm run verify` passes
