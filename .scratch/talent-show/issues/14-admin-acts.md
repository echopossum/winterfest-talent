# 14: Admin: Acts

**What to build:** An Admin sees every Act in any state (Registered, Checked In, Performed, Withdrawn) with search, and can edit any Act at any time, replace or remove its Audio Track, withdraw it, or restore a Withdrawn Act to Registered with its original Stage Number. Covers spec stories 58–62 and the "Restoring" rule.

**Blocked by:** 05 (Audio Track on my Act)

**Status:** ready-for-agent

- [x] Admin-only Acts page listing all Acts with Stage Number, Lead Performer, Unit, Council, state, and Audio Track presence, plus a search box
- [x] Admin can open any Act and edit all fields, including after check-in, reusing the Act edit form
- [x] Admin can replace or remove any Act's Audio Track in any state
- [x] Admin can withdraw an Act in any state
- [x] Restore command returns a Withdrawn Act to Registered with its original Stage Number; fails if the owning account already has another non-Withdrawn Act
- [x] The Act detail view leaves room for the Scorecards section (ticket 15)
- [x] Tests: the Admin Act list includes every state and search works; Admin edit in every state; restore succeeds and keeps the Stage Number; restore conflict is rejected; non-Admins rejected

## Comments

- Domain: `src/lib/server/show/admin-acts.ts` (`listAllActs`, `getActForAdmin`, `restoreAct`), all Admin-only via `assertCanEnter(actor, 'admin')`. Search reuses `actSearchMatches` (exported from check-in.ts). `restoreAct` clears check-in/queue/performed times and maps the one-active-Act index violation to `already_has_act`; a non-Withdrawn Act gives `invalid_act_state`.
- Edit, withdraw and audio replace/remove reuse the existing `editAct`/`withdrawAct`/`attachAudioTrack`/`removeAudioTrack` (Admin allowed in any state); tests cover them.
- Remotes in `src/lib/remote/admin-acts.remote.ts` (forms take a hidden `actId`). `ActForm` gained an optional `children` snippet for that hidden field.
- Pages: `/admin/acts`, `/admin/acts/[id]` (has an empty `<section id="scorecards">` placeholder for ticket 15), `/admin/acts/[id]/edit`. Not browser-tested; type check, lint and domain tests only.
