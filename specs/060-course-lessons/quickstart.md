# Quickstart: Unit Lessons — validation guide

**Prerequisites**: local Postgres + Mailpit per `CLAUDE.md`; an admin account (the one matching `app.scheduling.teacher-email`); at least two units exist (see feature 059).

```powershell
# back-end/
./gradlew bootRun --args='--spring.profiles.active=local'   # applies V37__lessons.sql
# front-end/
npm run dev
```

## Scenarios

1. **Create (US1)** — sign in as admin → `/panel` → tab **Lecciones** → pick a course and unit → *Nueva lección* → title + description → save. It appears in that unit's list. Empty title/description shows a field error; a 101-char title is rejected.
2. **Duplicate** — create a second lesson with the same title (different capitalisation) in that unit → friendly 409 message. The same title in another unit works.
3. **Manage (US2)** — edit a lesson; move one up/down and reload (order persists); move a lesson to a unit in a different course (appears last there); delete with confirmation (remaining order contiguous).
4. **Unit delete guard** — in tab **Unidades**, try deleting a unit that has lessons → refused with "move or delete its lessons first"; after emptying it, delete succeeds. Moving a unit to another course keeps its lessons.
5. **Public view (US3)** — private window → `/cursos/b1` → click a unit card → `/unidades/{id}` lists lessons in order with title + description; a unit without lessons shows the empty state; "back to course" returns to `/cursos/b1`; an unknown id shows not-found.
6. **No units** — with no units in the database the Lecciones tab shows a hint pointing to **Unidades**.
7. **Authorization** — signed out or as a student, `POST /api/v1/admin/units/{id}/lessons` → 401/403; public `GET /api/v1/units/{id}/lessons` still works.

## Automated

`./gradlew test` — `LessonIntegrationTest` (create/edit/reorder/move/delete, validation, duplicate, authz, public page, unit-delete guard) runs in CI against throwaway Postgres; skipped locally.

Details: [data-model.md](data-model.md), [contracts/api.md](contracts/api.md).
