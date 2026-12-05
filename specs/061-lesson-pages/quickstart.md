# Quickstart: Lesson Pages — validation guide

**Prerequisites**: local Postgres + Mailpit per `CLAUDE.md`; an admin account (matching `app.scheduling.teacher-email`); at least one unit with one lesson (features 059/060).

```powershell
# back-end/
./gradlew bootRun --args='--spring.profiles.active=local'   # applies V38__lesson_pages.sql
# front-end/
npm run dev
```

## Scenarios

1. **Empty lesson (US1/US3)** — private window → `/cursos/{id}` → unit card → click a lesson → `/lecciones/{id}` shows "no content yet" with a link back to the unit.
2. **Build pages (US2)** — sign in as admin → `/panel` → **Lecciones** → *Páginas* on a lesson → create 3 pages (title + description; one with empty description). They appear in creation order. Empty title shows a field error; 101-char title / 301-char description are rejected.
3. **Read (US1)** — reload the lesson in the private window: "1 de 3", title + description; *Siguiente* → 2, 3 (no next on last); *Anterior* (hidden on first); jump-to-page control works; the URL changes to `?pagina=2`, etc.
4. **Address (FR-004a)** — on `?pagina=2` reload → page 2 stays; browser Back moves 3→2→1; copy link into another tab → same page. `?pagina=99` → last page, `?pagina=0` or `?pagina=abc` → page 1/first, URL corrected.
5. **Edit & delete** — edit page 2's text → reload public view shows it; delete page 1 (confirm) → remaining pages renumbered, a shared link to the old last number clamps.
6. **Limit** — create pages until 50 → the 51st is refused with a clear message (`409 LESSON_PAGE_LIMIT_REACHED`); fire two creates at 49 (e.g. two browser tabs) → exactly one succeeds.
7. **Lesson lifecycle (US3)** — move a lesson with pages to another unit (Lecciones tab) → pages intact; delete a lesson → `GET /api/v1/lessons/{id}` → 404 and its pages are gone.
8. **Authorization** — signed out or as a student, `POST /api/v1/admin/lessons/{id}/pages` → 401/403; public `GET /api/v1/lessons/{id}` still works.
9. **Mobile** — resize to 375 px: long title/description wrap, no horizontal scroll, controls usable.

## Automated

`./gradlew test` — `LessonPageIntegrationTest` (create/edit/delete/compaction, 50 limit, validation, authz, public read, cascade on lesson delete, move keeps pages) runs in CI against throwaway Postgres; skipped locally.

Details: [data-model.md](data-model.md), [contracts/api.md](contracts/api.md).
