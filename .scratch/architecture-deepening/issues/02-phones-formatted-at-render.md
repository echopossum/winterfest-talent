# 02: Phones formatted at render; "first name and last initial" helper

**What to build:** Phone formatting moves from the server's Act details module to the browser-safe display helpers, next to the Lead Performer name and Unit helpers, and pages format phones when they render. A new display helper gives the Projector View's "first name and last initial" name. The server always sends raw digits. Visibly, the Admin Acts list now shows formatted phones like every other page. Spec: `.scratch/architecture-deepening/spec.md`, section "Act views" (display helpers and thin remote functions).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Phone formatting lives in the display helpers. Its test moves from the registration tests to the display helper tests.
- [ ] A short-name helper gives first name plus the capitalised initial of the trimmed last name (`Jamie R.`), with display helper tests. The Projector View uses it, and its output is unchanged.
- [ ] The Owner's Act read and the Admin single-Act read return the raw phone. The Results remote function returns what the show module gives it, without reshaping phones (ADR 0003).
- [ ] My Act, the Admin Act page, the Admin Acts list and Results all show phones as "(555) 123-4567". `tel:` links use the plain digits.
- [ ] The Act edit form (Owner and Admin) prefills a formatted phone, so it looks as it does today. Saving still accepts formatted or unformatted input.
- [ ] Phone normalising and parsing on input stay where they are.
- [ ] Every Svelte change passes `svelte-autofixer`.
- [ ] `npm run verify` passes
