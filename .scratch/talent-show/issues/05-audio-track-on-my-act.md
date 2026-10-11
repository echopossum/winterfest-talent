# 05: Audio Track on my Act

**What to build:** A Lead Performer can optionally attach one Audio Track when registering, and replace or remove it while the Act is editable. Files up to about 100 MB in common audio formats upload successfully. Audio Tracks are stored on the `audio-data` volume through a small audio storage module, and are never publicly accessible. Covers spec stories 17, 23, 87, 90, "Module: audio storage", and ADR 0002.

**Blocked by:** 04 (Edit and withdraw my Act)

**Status:** ready-for-agent

- [ ] Audio storage module with put, get (stream), delete, and list over a configured root directory; files stored as `<act id>/<uuid>.<ext>`
- [ ] Audio Tracks schema: Act (unique), storage key, original filename, content type, size, `uploaded_at`
- [ ] Domain commands: attach, replace, and remove an Audio Track reference, under the same lock rules as editing the Act (owner while Registered and Registration Open; Admins any time)
- [ ] Upload accepts mp3, m4a/aac, wav, ogg, and flac by content type and extension, up to 100 MB; anything else gets a clear form error
- [ ] Replacing writes the new file before deleting the old one, and leaves no orphaned file
- [ ] Registration and edit forms include the optional file field; home page shows the current track's original filename with Replace and Remove while editable
- [ ] No route serves audio publicly (downloads come in ticket 18)
- [ ] Storage tests against a temp directory: put/get round-trip, delete, list, replace leaves no orphan
- [ ] Domain tests: attach/replace/remove permitted and locked per the edit rules
