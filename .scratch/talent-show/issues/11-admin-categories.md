# 11: Admin: Categories

**What to build:** A fresh deployment comes with last year's Categories already set up. An Admin can add, rename, reorder, set the maximum of, mark as Bonus, and remove Categories from a Categories page. Covers spec stories 70–71. Categories Locked comes in ticket 12, once Scorecards exist.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [x] Categories schema: name, maximum score, Bonus flag, position
- [x] Seeded on first run: Originality/Creativity, Entertainment Value, Audience Appeal, Skill Level, Aesthetic Appeal (each 0–10), and Judge's Choice (0–5, Bonus)
- [x] Admin-only Categories page with create, update (name, maximum, Bonus), reorder, and delete
- [x] Categories query returns Categories in position order with a locked flag (always false until ticket 12)
- [x] Validation: non-empty name, whole-number maximum of at least 1
- [x] Tests: seed contents; each operation; validation; non-Admins rejected

## Comments

**Implemented** (2026-10-23). Notes for later tickets:

- `category` table (`id` identity, `name`, `maximum`, `bonus`, `position`). The seed is custom SQL appended to the generated `drizzle/0001_categories.sql`, so it runs with `migrate` on first deploy. If you regenerate that migration, re-add the `INSERT`.
- Tests truncate every table before each test, so the seed is checked through `inject('categoriesAfterMigration')`, captured in `src/test/global-setup.ts` right after migrating. Every other test starts with no Categories.
- Domain module: `listCategories` returns `{ categories, locked }`, with `locked` hard-coded to `false`. `createCategory` (appends at the end), `updateCategory`, `moveCategory({ id, direction: 'up' | 'down' })` (swaps with the neighbour; does nothing at either end), and `deleteCategory`. A missing id gives `validation_failure`. **For ticket 12:** compute `locked` in `listCategories` and add the `categories_locked` check to the four writes. The page already disables everything and shows a notice when `locked` is true. `listCategories` is Admin-only for now; widen it (or add a Judge-facing query) when Judging needs Categories.
- Remote functions are in `src/lib/remote/categories.remote.ts`; the page is at `/admin/categories`, linked from `/admin`. The forms work without JS: rows use `.for(id)`, and the move form has two submit buttons for `direction`.
- Smoke-testing remote forms with curl: send `Accept: text/html`. With curl's default `*/*`, SvelteKit treats the POST as a JSON action request and answers 405.
