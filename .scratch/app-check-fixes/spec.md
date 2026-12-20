# Spec: Fixes from the full app check

Status: ready-for-agent

Vocabulary follows `CONTEXT.md`. This spec updated one entry: **Results** (only a Performed Act can be missing Scorecards). Relevant ADRs:

- `docs/adr/0001-one-show-per-deployment.md`: one show, so one show time zone fixed in code.
- `docs/adr/0003-remote-functions-and-async-svelte.md`: remote functions stay thin adapters over the show module.
- `docs/adr/0004-act-lifecycle-one-module-show-wide-lock.md`: no change to how moves are made or refused.
- `docs/adr/0006-hosted-on-vercel-and-neon.md`: the server runs in UTC, which is why displayed times are wrong today.

Nothing here contradicts an ADR, and no decision needed a new one.

It comes from a full browser check of the app on a test database (December 2026), followed by a grilling session that settled every decision below.

## Problem Statement

The app works end to end, but a walk through every role turned up problems that would hurt on show day (February 26–28, 2027), and some already matter when registration opens on January 15:

- **Stage Number search misses.** Acts read their number off the "Your Stage Number #14" banner, but searching "#14" in Check-In (or on the Admin Acts list) finds nothing. A bare "7" matches anything containing a 7.
- **Results cries wolf.** Every Act that hasn't performed yet is flagged as missing Scorecards, so the banner said "14 Acts are missing Scorecards" when no Judge had missed anything. The warning that should catch a forgotten Scorecard gets ignored.
- **One tap at the check-in desk can cost an Act its place.** Undo check-in in the Checked In list has no confirmation, and an Act checked in again goes to the back of the Running Order. Undo is also offered for a scored On Stage Act, only to be refused.
- **Times will be wrong after the move to Vercel.** Times are formatted while the page renders on the server, which runs in UTC there. A 6:15 pm check-in would show as 11:15 pm, and the browser doesn't correct it.
- **People land in the wrong place.** Staff and Judges who sign in land on the registration form, not their own area.
- **Check-In doesn't fit a phone.** The Check in button is off-screen on a 360–390px phone. On a desktop, Results and Media Links scroll sideways inside a narrow column.
- **The tab icon is the default Svelte logo.**
- **Admin hides who is On Stage.** The Admin Acts list shows "Checked In" for the On Stage Act, and sorting by Status is alphabetical.
- **Double taps show false errors.** A double tap on Mark Performed advances one Act (correctly), then shows "This Act is not in the Running Order."
- **The Judging page has rough edges.** Admins see a My Scorecards link that answers 403. Review Scorecard is greyed out with no reason given. The confirm when scoring on behalf of a Judge doesn't name the Judge. A blank Bonus Category reads "0 / 5".
- **Errors look different everywhere.** Some are boxed, some are plain red text, and a score edit's error appears far from the score. Field errors sit inside the field's label, so screen readers read them as part of the field's name.
- **Navigation is inconsistent.** Back links are written four ways, and many pages have no title of their own, so browser tabs all look alike.
- **Two smaller form and display mismatches.** The Unit number field stays filled in when the Unit type is Other, though the number is discarded on save. Media Links shows Stage Numbers as "#001".
- **The Projector View isn't centred** on screens that aren't exactly 16:9, and its page has two main regions.

## Solution

Fourteen independent fixes, each one ticket:

1. **Stage Number search:** "#7" finds only Act #7. Any other word keeps today's match-anywhere behaviour. The rule lives in the shared table filter, so it covers Check-In, Admin Acts, Results and Media Links.
2. **Missing Scorecards:** Results still lists every Act that isn't Withdrawn, but only a Performed Act can be flagged as missing Scorecards, and only those count in the banner.
3. **Check-In Undo:** the Checked In list's Undo asks first. The toast's Undo, shown right after a check-in, stays one tap. Undo is hidden for an Act that has a Scorecard.
4. **Show time zone:** every displayed time is in America/New_York, the same on the server and in every browser, labelled ET where it isn't obvious.
5. **Landing after sign-in:** Admins go to Admin, Staff to Staff and Judges to Judging. Anyone without a role goes to Home. Home itself never redirects and stays one tap away in the header.
6. **Layout widths:** on phones, Check-In shows #, name and the Check in button, with Unit moved into the expandable details. On desktop, the Admin table pages get a wider column.
7. **Favicon:** the Winterfest roundel on a dark circle, plus a home-screen icon.
8. **Admin status:** Admin shows On Stage for the On Stage Act, and Status sorts in show order (Registered, Checked In, On Stage, Performed, Withdrawn).
9. **Double taps:** while a show-day action is saving, that page's action buttons are disabled and the pressed one shows as busy.
10. **Judging page:**
    - My Scorecards is hidden for Admins.
    - Review Scorecard explains what's missing.
    - Scoring on behalf of a Judge names that Judge in the confirm.
    - A blank Bonus Category shows "–".
11. **One error pattern:** an error about a whole action appears in one alert at the top of its section. An error about one field appears under that field, linked to it, not inside its label.
12. **Navigation:**
    - Every back link reads "← Area".
    - Every page has a title "<Page> · Winterfest Talent Show".
13. **Forms and display:**
    - The Unit number field is hidden while Other is selected.
    - Media Links shows "#1".
14. **Projector View:** the canvas is centred with dark bars on any screen. The page has its own bare layout with exactly one main region.

## User Stories

1. As a Staff member at the check-in desk, I want to type "#14" and see only Act #14, so that I can check in an Act straight from the number on its phone.
2. As a Staff member, I want typing a name or unit number to work as it does today, so that I can find an Act that doesn't know its Stage Number.
3. As an Admin, I want the same "#14" search on Admin Acts, Results and Media Links, so that every list finds Acts the same way.
4. As an Admin choosing Finalists, I want only Performed Acts flagged as missing Scorecards, so that the warning means a Judge actually missed an Act.
5. As an Admin, I want Acts that haven't performed to still appear in Results with their Scorecard count, so that I can see the whole show and contact anyone.
6. As an Admin, I want the missing-Scorecards banner to count only flagged Acts, so that a non-zero count always needs action.
7. As a Staff member, I want the Checked In list's Undo to ask before removing an Act from the Running Order, so that a slip of the finger doesn't send an Act to the back.
8. As a Staff member, I want the confirmation to name the Act and say it will lose its place, so that I know what I'm agreeing to.
9. As a Staff member who just checked in the wrong Act, I want the toast's Undo to work in one tap, so that I can fix the mistake I just made.
10. As a Staff member, I want no Undo button for an Act that has a Scorecard, so that I'm not offered something that will be refused.
11. As a Staff member, I want check-in times shown in local Gatlinburg time, so that they match the clock on the wall.
12. As an Admin, I want every timestamp in the app (Admin Acts, Media Links changes, Scorecard submissions) in the show's time zone, so that times agree across pages and devices.
13. As anyone reading a time, I want the time zone marked where it might be unclear, so that I never wonder whether a time is UTC.
14. As a Judge, I want to land on Judging when I sign in, so that I can start scoring without hunting for a link.
15. As a Staff member, I want to land on Staff when I sign in, so that check-in and backstage are one tap away.
16. As an Admin, I want to land on Admin when I sign in, so that I start where I work.
17. As a Lead Performer, I want to land on Home when I sign in, so that I see my Act as I do today.
18. As a Staff member helping a walk-up Act, I want Home and its registration form still reachable from the header, so that I can open the form on a desk phone.
19. As a Staff member using a phone, I want the Check in button visible on every row without scrolling sideways, so that check-in is fast.
20. As a Staff member using a phone, I want Unit and Council in the row's details, so that I can still confirm I have the right Act.
21. As an Admin on a laptop, I want Results, Media Links, Acts and Users to use the width of my screen, so that I can read a row without scrolling sideways.
22. As anyone reading a form or the Judging page, I want those pages to keep a readable column width, so that lines don't stretch across a wide screen.
23. As anyone with the app in a browser tab, I want a Winterfest icon, so that I can find the tab.
24. As a Staff member who saves the app to a phone's home screen, I want the Winterfest mark as its icon, so that it's easy to open on show day.
25. As an Admin, I want the Admin Acts list to show which Act is On Stage, so that it agrees with Backstage and Judging.
26. As an Admin, I want sorting by Status to follow the show's flow, so that the Acts at each stage are grouped in a sensible order.
27. As a Judge, I want "Just Performed" to stay a Judging label, so that Admin's statuses describe the lifecycle, not who to score.
28. As a Staff member backstage, I want a double tap on Mark Performed to count once and show no error, so that I don't think something broke mid-show.
29. As a Staff member, I want the button I pressed to show it's working, so that I know my tap registered.
30. As two Staff members on two phones, I want a real conflict still reported, so that neither of us thinks a refused move happened.
31. As an Admin, I want no My Scorecards link on Judging, so that I'm not sent to a page that refuses me.
32. As a Judge, I want to know why Review Scorecard is disabled and how many Categories are left, so that I can finish the Scorecard.
33. As a Judge who tried to review too early, I want the unscored Categories marked, so that I can find them on a small screen.
34. As an Admin scoring on behalf of a Judge, I want the confirm to name that Judge and the Act, so that I don't file a Scorecard under the wrong name.
35. As a Judge, I want a Bonus Category I left blank to show as not awarded, so that the review doesn't look like I gave a zero on purpose.
36. As anyone whose action was refused, I want the reason in one obvious place at the top of the section, so that I see it.
37. As anyone who mistyped a field, I want the error right under that field, so that I know what to fix.
38. As an Admin editing a score on an Act's page, I want the error under that score, so that I know which one was rejected.
39. As a screen reader user, I want a field's error announced as its description, not mixed into its name, so that the form makes sense.
40. As anyone moving between pages, I want every back link written "← Area" in the same place, so that I always know how to go up.
41. As anyone with several tabs open, I want each page's own title in its tab, so that I can tell the tabs apart.
42. As a Lead Performer registering with Unit type Other, I want the Unit number field to go away, so that I'm not asked for something that won't be saved.
43. As an Admin editing an Act, I want the same Unit number behaviour, so that the form matches what is stored.
44. As a Staff member on Media Links, I want Stage Numbers shown as "#1" like everywhere else, so that numbers look the same on every page.
45. As the audience, I want the Projector View centred with even bars on any screen, so that it looks deliberate on the venue's projector.
46. As a screen reader user, I want the Projector View to have one main region and no site header, so that the page structure is clean.

## Implementation Decisions

- **Stage Number search** lives in one pure, browser-safe matcher used by the shared data table's global filter. The filter splits on spaces and every word must match, as today. A word of "#" followed by digits matches only the row whose Stage Number equals that number. Any other word keeps the current case-insensitive, match-anywhere behaviour over the row's searchable values. Each table tells the matcher which value is its Stage Number (for example a column id or accessor option on the table), so tables without Stage Numbers, such as Users, are unaffected.
- The server-side search behind the Check-In list and the Admin Acts list is always called with an empty query. Remove it, including its query parameter on the Check-In and Admin Acts reads and the remote functions, so that only one search rule exists. Refresh calls that pass the empty-string argument change with it.
- **Missing Scorecards:** the Results read flags an Act as short only when it has Performed and has fewer Scorecards than the Judging Panel. The short count follows the flag. Acts that haven't performed keep their Scorecard count with no flag. The Results page wording stays the same.
- **Check-In Undo:** the Checked In list's Undo opens the existing confirmation dialog. The title names the Act (Stage Number, first name, last initial). The body says it leaves the Running Order and goes to the back if checked in again. The toast's Undo stays immediate. The Running Order read tells the page whether each Act has a Scorecard, using the same fact that the lifecycle refusal uses, and Undo isn't rendered for a scored Act. The server refusal stays as it is.
- **Show time zone:** one constant, America/New_York, in the browser-safe display helpers. Every displayed time goes through display helpers that always pass that time zone: Check-In's checked-in time, Admin Acts, Media Links changes and Scorecard submission times. The existing timestamp helper loses its "viewer's zone" default. A short time is labelled "ET" once per list or page, not on every row, where the page doesn't already make it obvious. Stored values don't change.
- **Landing after sign-in:** the areas module gains one rule for which area an actor lands in: Admin → Admin, Staff → Staff, Judge → Judging, anyone else → Home. After a successful sign-in, the remote function asks it, using the actor that was just signed in, and redirects there. Sign-up still goes to Home. Home has no redirect, and the header's Home link stays for everyone.
- **Layout widths:**
  - The root layout's single column becomes a per-page choice. The default stays narrow. Admin Acts, Results, Media Links and Users opt into a wide column, about max-w-6xl.
  - The data table supports columns hidden below the small breakpoint. On Check-In, Unit uses this, while #, name and Check in stay visible. The expanded details already show Unit and Council.
  - The Checked In list's rows wrap so that Undo stays on-screen.
- **Favicon:** generate a favicon (SVG or PNG plus ICO fallback as practical) and a 180×180 apple-touch-icon from the white roundel, on a dark circle in the restyle's Catppuccin base colour. The default Svelte logo goes away. Generating the images must add no dependency, because of the dependency freeze. Use a tool already available or a one-off script outside the build.
- **Admin status:** the Admin Acts read marks the On Stage Act, from the stage module's existing On Stage rule rather than a new query. Admin's status label shows On Stage for it. Status sorting uses a fixed show-flow order defined beside the status labels: Registered, Checked In, On Stage, Performed, Withdrawn. Just Performed never appears in Admin.
- **Double taps:** on Check-In, Backstage and the Admin Act page actions, a page-level pending state disables every action button while one action is in flight. The pressed button shows a busy state with an accessible label. The buttons come back once the action and its refreshes settle, whether it succeeded or failed. Server refusals are shown as today.
- **Judging page:**
  - My Scorecards is rendered only for Judges.
  - Next to Review Scorecard, a hint counts the Categories that still need a score, excluding Bonus Categories ("Score every Category to review (2 left)").
  - After a review attempt with Categories unscored, those Categories are marked as needing a score.
  - When scoring on behalf of a Judge, the confirm's title names the Judge and the Act.
  - In the review, a blank Bonus Category shows "–", and the total is unchanged.
- **Error pattern:**
  - A single alert component for errors about a whole action. It is announced, appears at the top of its section, and has consistent spacing from headings.
  - The shared field component renders its errors under the control and outside the label, connected to the control as its description.
  - A score edit on an Act's Admin page shows its error under that score.
  - Every page that shows boxed or plain-text action errors switches to the alert.
  - No colour or theme decisions: the restyle themes these components later.
- **Navigation:**
  - Every back link reads "← <Area>" ("← Admin", "← Acts", "← Staff", "← Judging") and sits above the heading.
  - Every page sets its title as "<Page> · Winterfest Talent Show". An Act's Admin page uses "#<Stage Number> <first name> <last initial>.". Home is "Winterfest Talent Show".
- **Forms and display:**
  - The Act form hides the Unit number field while Unit type is Other, and the server rule that clears it stays.
  - Media Links shows "#<Stage Number>" without padding, using the same Stage Number display as elsewhere, and sorts that column numerically.
- **Projector View:**
  - The scaled 1920×1080 canvas is centred on both axes over a dark background, whatever the screen's shape.
  - The Projector View uses its own layout without the site header or the narrow column, so that the page has exactly one main region.
  - Polling and content are unchanged.

## Testing Decisions

- Good tests check behaviour through a module's public interface: what a read returns, what a helper outputs. They don't assert on markup, query shape or private functions. New tests sit beside the existing ones and follow their setup.
- **Show module, against Postgres** (prior art: `results.test.ts`, `areas.test.ts`, `admin-acts.test.ts`, `check-in.test.ts`):
  - Results flags a Performed Act with too few Scorecards. It doesn't flag a Registered or Checked In Act with none. The short count matches the flags.
  - The Admin Acts read marks exactly the On Stage Act.
  - The Running Order read reports whether each Act has a Scorecard.
  - The landing area for each role and for a user without a role.
- **Pure helpers, unit tests** (prior art: `act-display.test.ts`, `judging-selection.test.ts`):
  - The search matcher: "#7" matches #7 but not #17 or #70, a bare "7" still matches anywhere, multiple words must all match, and case is ignored.
  - Time formatting gives Eastern time when the test process runs in UTC. Set the process time zone in the test, or assert a known instant's output.
  - Status labels, including On Stage, and the show-flow sort order.
  - Stage Number display without padding.
- **Browser check recorded in each UI ticket** (prior art: `.scratch/confirm-dialog-in-form/issues/01-confirm-dialog-submits-its-form.md`). This covers what has no unit seam: dialogs, disabled and busy buttons, phone and desktop layouts, favicon, error placement, titles and back links, and the projector. The repo has no component or end-to-end test setup, and adding one would break the dependency freeze.
- Every Svelte change passes `svelte-autofixer`, and `npm run verify` passes for every ticket.

## Out of Scope

- The restyle (dark Catppuccin, shadcn theming) in `.scratch/show-season-launch/`. These fixes are about layout and behaviour, and the restyle builds on them.
- Making the Projector View staff-only (a later plan).
- Letting Admins change the show time zone, or showing times in each viewer's own time zone.
- Redirecting signed-in users away from Home.
- Changing how refusals are decided, or the lifecycle and Scorecard locks.
- Component or end-to-end test tooling.
- Any dependency change.

## Further Notes

- Ticket order matters only where tickets touch the same page:
  - Ticket 09 builds on ticket 03 (both change Check-In's buttons).
  - Ticket 14 builds on ticket 06 (both change the root layout).
  - The rest can go in any order.
- Ticket 04 (time zone) must land before the move to Vercel. Ticket 11 (error pattern) should land before the restyle, so the restyle has one alert and one field component to theme.
- Test data in the local container from the app check can be thrown away, including the `qa-*@check.test` accounts and Act #14 "Quinn Tester".
