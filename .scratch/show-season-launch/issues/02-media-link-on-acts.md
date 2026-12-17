# 02: Media Link on Acts

**What to build:** A Lead Performer can give one optional Media Link (a YouTube, Google Drive or any other web address) when registering or editing their Act, and see and open it on My Act. Admins can set or change any Act's Media Link at any time and see it in the Admin Acts list and on the Act's detail page. The app records when the Media Link last changed. It never shows the Media Link on the Projector View or to Judges. See spec step 1 (Schema, Changed-at rule, Validation, Part of Act details, Who can see it) and user stories 1–10, 19–20.

Audio Tracks are left in place; ticket 03 removes them. This ticket's migration only adds the two columns.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Acts have a nullable Media Link and a nullable Media Link changed-at time, added by a new migration
- [ ] The Media Link is a field of the Act details schema, saved by register, owner edit and Admin edit under their existing rules (owner only while Registered; Admin any time)
- [ ] Input is trimmed; blank means no Media Link (and clears an existing one)
- [ ] Only absolute `http:`/`https:` URLs of at most 2048 characters are accepted; `ftp:`, relative, `javascript:` and over-length values are refused with `validation_failure` and the message "Enter a full web address starting with https://"
- [ ] The changed-at time is set when the stored link is set, replaced or cleared, and left alone by an edit that doesn't change it
- [ ] My Act, the Admin Acts list and the Admin Act detail page show the link, opening in a new tab with `rel="noopener noreferrer"`
- [ ] Show module tests prove the rules above and that the Media Link appears in neither the Projector View data nor the Judging data
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`
