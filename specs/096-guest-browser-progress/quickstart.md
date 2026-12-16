# Quickstart: Guest Course Progress

## Prerequisites

- Local setup from `CLAUDE.md` (PostgreSQL `kuky_dev`, `kuky_test` for tests, Mailpit).
- A course with at least one unit holding two lessons with published pages, one page containing an activity (create in `/panel` → Lecciones → Páginas, then **Publicar**).

```bash
cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'   # :8081
cd front-end && npm run dev                                                 # :8080
```

## Automated checks

```bash
cd back-end && ./gradlew test --tests '*ProgressIntegrationTest*'
cd front-end && npm run lint && npm run build
```

Integration tests should cover (see [contracts/api.md](contracts/api.md)):

1. Public outline signed out → 200, published pages only, empty units/lessons omitted, no `completed` field; unknown course → 404.
2. Bulk upload: mixes of new, already-completed (keeps `completed_at`), unknown, malformed and never-published ids → only valid new ones recorded, `recorded` correct; repeat → `recorded: 0`; 1,001 ids → 400; no body → 400; signed out → 401.
3. Existing own-account endpoints still return the same results.

## Manual scenarios (browser)

Use a private-off window with the dev tools Application → Local Storage panel open.

1. **Guest Continuar (US1)** — signed out, open a lesson: bottom bar shows Comprobar/Continuar (disabled until the activity is done) and the guest note. Continue page 1 → `kuky.progress.v1` holds its id; page number 1 shows a check and "Completada" when revisited; reload keeps it. At ≥1280px the course outline shows the check.
2. **Navigation** — Continuar on the last page goes to the next lesson's first page; on the unit's last lesson, to the unit page.
3. **Course and unit pages (US2)** — `/cursos/{id}` and `/unidades/{id}` show bars/counts matching the stored pages; empty units/lessons show "no content yet". Unpublish/delete a completed page in the panel → counts drop accordingly. To compare exactly: as a guest, complete pages P1–P3 and note the course and unit counts. Register, so the pages are uploaded, and confirm the counts are unchanged.
4. **Carry-over (US3)** — with 2–3 stored pages, register (or sign in) via `/cuenta`: one `PUT /api/v1/me/progress/pages` in the Network panel, the key is emptied, no message shown, course page counts include the pages. Sign out → guest view starts empty.
5. **Failed upload** — as a guest, store 2 pages; in dev tools block the request URL `*/me/progress/pages`; sign in → sign-in works, the key keeps its pages; unblock and reload any course page → uploaded and cleared.
6. **Signed-in unchanged** — while signed in, Continuar writes nothing to local storage; everything behaves as in spec 078.
7. **Storage blocked (US4)** — block site data for `localhost` (browser settings) and open a lesson signed out: today's Siguiente navigation and "Inicia sesión para guardar tu progreso" note, no console errors; course/unit pages without bars.
8. **Corrupt data** — set `kuky.progress.v1` to `nonsense` → pages behave as a guest with no progress; next Continuar rewrites a valid value.
9. **Preview untouched** — with guest pages stored, sign in as the teacher and open a page preview and the builder. `kuky.progress.v1` is not written by them; any guest pages still stored are uploaded once, as for any account (scenario 4).
