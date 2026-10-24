# 18: Audio page and downloads

**What to build:** The audio person (Staff or Admin) has an Audio page listing every non-Withdrawn Act with an Audio Track and when it was last uploaded. From there they can download a single Audio Track, download all of them as one zip, or download a zip of only the tracks uploaded or replaced since a time they choose. Files in the zips are named by zero-padded Stage Number and Lead Performer (for example `073 - Jamie R.mp3`) so the laptop folder sorts by number. Audio is never publicly accessible. Covers spec stories 83–87.

**Blocked by:** 05 (Audio Track on my Act)

**Status:** ready-for-agent

- [x] Audio list query (Staff and Admin): non-Withdrawn Acts with an Audio Track, with Stage Number, Lead Performer, original filename, size, and `uploaded_at`; the page polls every 3 seconds
- [x] Single-file download server endpoint streams the file, named `NNN - First L.<ext>`; requires Staff or Admin
- [x] "Download all" server endpoint streams a zip built on the fly, covering non-Withdrawn Acts only
- [x] "Download changed since <time>" endpoint streams a zip of tracks whose `uploaded_at` is after the chosen time
- [x] Endpoints return 401/403 for anonymous users, users with no role, and Judges
- [x] Tests at the level that produces zip entries: `NNN - First L.ext` naming with three-digit zero padding; Withdrawn Acts excluded; "changed since" filtering

## Comments

- Domain: `show/audio-downloads.ts` (`listAudioTracks`, `downloadAudioTrack`, `downloadAllAudio`, `downloadAudioChangedSince`), all gated by the staff area (Staff + Admin). Zips are built on the fly with `fflate` (stored, not compressed). Endpoints under `src/routes/staff/audio/download*`; routes map DomainErrors via `runAsActor` (401 anonymous, 403 otherwise). Endpoint-level 401/403 are covered by the domain tests, not by HTTP tests.
- Zip/file name: `NNN - First L.ext` (extension from the stored key, which was validated on upload).
