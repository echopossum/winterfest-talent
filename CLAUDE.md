Run `npm run verify` (type check, Prettier, ESLint, tests) before reporting work done; the pre-commit hook runs it too. Tests need Docker.

Dependency freeze, January 15 to February 28, 2027 (registration through the show): change no dependency except for a security patch that passes `npm run verify`. Remove this line after the show.

## Svelte

Run every Svelte change through the Svelte MCP `svelte-autofixer` until it is clean. `experimental.async` is enabled (ADR 0003), so `await` in markup and `$derived` is intended; disregard that suggestion. For Svelte 5 / SvelteKit questions, `list-sections` then `get-documentation`.

## Agent skills

When Grilling, ask one question at a time

When implementing a spec or its tickets, delegate each ticket to the `implementer` agent (Sonnet, medium effort), never to `general-purpose` or a fork, and don't override its model or effort.

### Issue tracker

Issues and specs are local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-label vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
