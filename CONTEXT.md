# Winterfest Talent Show

Registration and day-of running of the talent show at the BSA Winterfest event: signing up Acts, checking them in, ordering performances, and judging them.

## Language

### Registration

**Act**:
The registered entry in the talent show: the thing that gets a Stage Number, checks in, performs, and is judged. An account can own at most one Act.
_Avoid_: Registration, registrant, entry, participant

**Lead Performer**:
The person who is on stage and represents the Act; their name identifies the Act on the Projector View. Usually the account holder; if a parent registers for a Scout, the Lead Performer is still the Scout. The Act's Contact Details are how to reach the Lead Performer (or whoever registered for them).
_Avoid_: Primary contact, registrant, owner

**Contact Details**:
An Act's email and phone. Only Admins and the account that owns the Act ever see them; Staff and Judges never do, not even on show day. To reach an Act, Staff ask an Admin.
_Avoid_: Contact info, PII

**Performer**:
Anyone else on stage as part of an Act besides the Lead Performer, recorded by name only.
_Avoid_: Additional member, participant

**Media Link**:
An optional web address an Act supplies, pointing to the media to play during its performance (typically a YouTube video or a Google Drive file); at most one per Act. The show's audio person fetches the media from each Media Link onto a laptop before the show and plays it from there. The show never holds the media itself. Staff and Admins can see Media Links, on the Media Links list only; Judges never do.
_Avoid_: Audio Track, MP3, music, backing track, file, upload

**Unit**:
The Scouting group an Act comes from, identified by unit type (Post, Crew, Ship, Troop, or Other) and unit number (e.g. Post 224). Unit numbers are not unique across Winterfest, so a Unit is only fully identified together with its Council.
_Avoid_: Group, team

**Council**:
The BSA council or agency that supports an Act's Unit. Used to tell apart same-numbered Units from different places (e.g. two Post 224s).
_Avoid_: Agency, district, supporting organization

**Stage Number**:
The permanent number assigned to an Act when it registers, used to call it to the stage. Assigned sequentially from 1, never changed, and never reused, even after an Act withdraws. It identifies an Act; it is not its place in the Running Order.
_Avoid_: ID, registration number, position

**Registration Open**:
The admin-controlled switch that decides whether new Acts can register. It does not affect existing Acts: a Lead Performer can still edit their Act until it is Checked In. Admins may close it for a while (for example if the show fills up) and reopen it on show day for walk-up Acts. The site stays live either way.
_Avoid_: Deadline, registration window

**Withdrawn**:
An Act that has pulled out of the show. It is kept on record (its Stage Number stays reserved) but takes no further part. A Lead Performer can withdraw their own Act until it is Checked In; after that only an Admin can. An Admin can also withdraw a Performed Act (for example a disqualification), which removes it from Results; a scored Act that has not Performed cannot be withdrawn (mark it Performed first). An Admin can restore a Withdrawn Act with its original Stage Number: an Act that had Performed returns to Performed (Scorecards intact, back in Results), any other returns to Registered and must be checked in again. Deleting an account never withdraws a Performed Act or a scored Act that has not Performed; it only detaches them from their owner.
_Avoid_: Deleted, cancelled

### People and Roles

**Staff**:
A role for show-day volunteers who run Check-In and Backstage, and nothing else.
_Avoid_: Volunteer, check-in user, backstage user

**Judge**:
A role for people who score Acts. Judges can use Judging only.

**Admin**:
A role with full access: Judging, Check-In, Backstage, and the admin panel. Only Admins can grant or revoke roles.
_Avoid_: Administrator, organizer

An account holds at most one role; an account with no role can only manage its own Act.

### Judging

**Category**:
A criterion Acts are judged on, with its own maximum score (e.g. Originality/Creativity 0–10). Scores are whole numbers. Every Category must be scored on a Scorecard, except a Bonus Category. Admins manage the list of Categories; all Categories carry equal weight.
_Avoid_: Criterion, metric, rubric item

**Bonus Category**:
A Category a Judge may leave unscored, counting as 0 if left blank (e.g. Judge's Choice, 0–5).
_Avoid_: Optional category, extra credit

**Judging Panel**:
Every account with the Judge role. Only the Judging Panel has Scorecards; Admins never sit on it, even though they can use Judging.
_Avoid_: Judges list, jury

**Scorecard**:
One Judge's scores for one Act, one score per Category. Each Judge has at most one Scorecard per Act; only an Admin can change it afterwards. An Act with Scorecards is always On Stage, Performed, or Withdrawn, and lifecycle moves never delete Scorecards.
_Avoid_: Score, rating, ballot

**Scoring on Behalf**:
An Admin filling in a Scorecard for an absent Judge. The Scorecard belongs to that Judge (filling their one slot for the Act) and records which Admin entered it.
_Avoid_: Proxy scoring, admin score

**Scorecard Total**:
The sum of all Category scores on one Scorecard.

**Act Score**:
The sum of an Act's Scorecard Totals across all Judges. Acts are ranked by Act Score; ties are settled by a person, not by the system. Comparable only because every Act is meant to receive a Scorecard from every Judge.
_Avoid_: Final score, average

**Categories Locked**:
While any Scorecard exists, Categories can no longer be added, removed, or changed, so every Scorecard is measured against the same Categories. Deleting the last Scorecard unlocks them.

**Results**:
The ranking of Acts by Act Score, visible only to Admins, used by the show's team to pick Finalists and contact them. Shows every Act's Contact Details, not only the Finalists', so the next-best Act can be reached if a Finalist doesn't respond in time. Shows, per Act, how many Scorecards it has against the size of the Judging Panel, so missing Scorecards are caught before Finalists are chosen. Lists every Act that isn't Withdrawn, but only a Performed Act can be missing Scorecards: an Act that hasn't performed yet shows its count without being flagged. Never shown publicly.
_Avoid_: Leaderboard, standings, winners display

**Finalist**:
One of the top 5 Acts by Act Score, invited to perform again on the final night. The final night is a showcase run outside the app: it is not checked in or judged again. Ties at the cut-off are settled by the show's team.
_Avoid_: Top five

**Placing**:
1st, 2nd, or 3rd place, decided by Act Score from the show itself (not by the final-night performance). Ties are settled by the show's team.
_Avoid_: Winner, rank

### Show Day

**Checked In**:
An Act that has arrived on the day and been checked in at the check-in desk. From this point the Act is locked: only an Admin can edit or withdraw it. Can be undone by the check-in desk, unless the Act has a Scorecard.
_Avoid_: Arrived, present

**Running Order**:
The queue of Acts waiting to perform: every Checked In Act that has not Performed, ordered by when it joined the queue. Check-in order, not Stage Number, decides who goes next.
_Avoid_: Waitlist, lineup, queue

**On Stage**:
The Act at the top of the Running Order: the one performing now. It stays On Stage until backstage marks it Performed.
_Avoid_: Current act, now performing

**Send to Back**:
Moving an Act that isn't ready when called to the end of the Running Order, without losing its check-in. Refused for an Act that has a Scorecard, since it would push a scored Act off stage.
_Avoid_: Skip, bump, defer

**Performed**:
An Act that has finished on stage and been marked so by backstage. It leaves the Running Order. Can be undone, unless the current On Stage Act has a Scorecard (the undone Act would push it off stage; mark that Act Performed first).
_Avoid_: Done, completed

**Just Performed**:
The Act most recently marked Performed, ignoring Withdrawn Acts: one Act for the whole show, the same for every Judge. Judges usually score it in the gap before the next On Stage Act begins. Undoing its Performed makes the Act Performed before it Just Performed again.
_Avoid_: Last act, previous act, just finished

**Projector View**:
A public, sign-in-free screen showing the Running Order, plus event branding and, while Registration Open is on, an invitation to register. Each Act appears only as Stage Number, Lead Performer's first name and last initial, and Unit (e.g. `#73 · Jamie R. · Troop 123`). A Unit of type Other is left off (`#73 · Jamie R.`).
_Avoid_: Waitlist display, board
