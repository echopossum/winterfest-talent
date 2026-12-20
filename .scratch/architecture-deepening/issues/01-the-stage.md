# 01: The stage: one read of On Stage, the Running Order, Just Performed and Performed

**What to build:** A new stage module whose one read takes the database or the caller's transaction and returns raw Act rows. It returns the On Stage Act (or none), the rest of the Running Order in queue order, the Just Performed Act (or none), and every Performed Act, most recent first. Every reader of those facts switches to it, and nothing visible changes. Spec: `.scratch/architecture-deepening/spec.md`, section "The stage". The terms are defined in `CONTEXT.md` (On Stage, Running Order, Just Performed, Performed).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The stage read owns all three ordering rules:
  - queue order: when the Act joined the queue, then Stage Number;
  - "most recent performance first": performed time descending, ties broken by the higher Stage Number;
  - Just Performed: the newest Performed Act, ignoring Withdrawn Acts.
- [ ] The Running Order query fragment and the On Stage query are private to the stage module. No other module builds its own Running Order or performance-order query.
- [ ] These all read the stage, each doing its own filtering and limits:
  - Check-In's Running Order listing;
  - Backstage (On Stage, next Acts, recently Performed);
  - the Projector View;
  - Judging's scorable Acts;
  - the lifecycle's undo-Performed guard;
  - Scorecard submission's "On Stage or Performed" check.
- [ ] Calls that run under the lifecycle lock read the stage inside the caller's transaction (ADR 0004).
- [ ] Judging's Act list, status labels and default Act are unchanged. So are Backstage, Check-In and the Projector View output.
- [ ] Existing tests pass unchanged (prior art: Backstage, Check-In, Projector View, Scorecards and lifecycle tests).
- [ ] New test through the public operations: after a sequence of moves (mark Performed several times, undo Performed, withdraw the newest Performed Act), Backstage's most recently Performed Act and Judging's Just Performed agree.
- [ ] No separate test file for the stage module. It is tested through the operations that use it.
- [ ] `npm run verify` passes
