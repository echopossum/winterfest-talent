# 03: Media Links page and CSV replace Audio Tracks

**What to build:** The audio person (Staff, or any Admin) gets a Media Links page listing every non-Withdrawn Act that has a Media Link, with its Stage Number, Lead Performer, Unit, Council, Media Link and when it last changed, sortable by Stage Number or by newest change, plus a CSV export for working offline. Every Audio Track feature is removed, so the app stores no media at all. See spec step 1 (Media Links listing, CSV export, Pages, Removed) and user stories 11–18, 21.

**Blocked by:** 02 (Media Link on Acts).

**Status:** ready-for-agent

- [ ] The show module returns the Media Links listing: one row per non-Withdrawn Act with a Media Link, sorted by Stage Number, under the same area permission as today's Audio page
- [ ] Judges and accounts with no role are refused the listing and the CSV
- [ ] The show module builds the CSV as text: columns Stage Number, Lead Performer, Unit, Council, Media Link, Changed At (ISO 8601); RFC 4180 quoting; same rows as the listing, sorted by Stage Number. The endpoint only adds the permission check and download headers
- [ ] The Media Links page replaces the Audio page in the Staff area, the Staff home links to it, links open in a new tab with `rel="noopener noreferrer"`, and the page can re-sort by changed-at, newest first
- [ ] All Audio Track code is gone: storage, domain code, the Audio page and its download endpoints, the replace/remove audio remote functions, file inputs, and their tests
- [ ] `AUDIO_DIR`, the request body size limit, the audio volume, the README upload-size note and the zip dependency are removed
- [ ] A migration drops the Audio Tracks table
- [ ] Show module tests cover listing contents and order, permission refusals, the CSV header, quoting of commas/quotes/newlines, and CSV rows matching the listing
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`
