# Quickstart: Course Units — validation guide

**Prerequisites**: local Postgres + Mailpit per `CLAUDE.md`; an admin account (the one matching `app.scheduling.teacher-email`).

```powershell
# back-end/
./gradlew bootRun --args='--spring.profiles.active=local'   # applies V36__units.sql
# front-end/
npm run dev
```

## Scenarios

1. **Create (US1)** — sign in as admin → `/panel` → tab **Unidades** → pick B1 → *Nueva unidad* → title + description → save. The unit appears in the B1 list. Empty title or description shows a field error; a 101-char title is rejected.
2. **Duplicate** — create a second B1 unit named in different capitalisation → `409` shown as a friendly message. The same title under A1 works.
3. **Manage (US2)** — edit the title; move a unit up/down and reload (order persists); move a unit to A2 (appears last there, gone from B1); delete with confirmation (remaining order stays contiguous).
4. **Public view (US3)** — open a private window → `/cursos/b1`: units listed in order with title + description; `/cursos/a2` for a course without units shows the empty state.
5. **Authorization** — as a student or signed out, `GET /api/v1/admin/courses/b1/units` → 403/401, `POST` likewise; public `GET /api/v1/courses/b1` still works.
6. **Courses untouched** — `GET /api/v1/courses` still returns exactly A1–B2.

## Automated

`./gradlew test` — `UnitIntegrationTest` (create/edit/reorder/move/delete, validation, duplicate, authz, public detail) runs in CI against throwaway Postgres; skipped locally.

Details: [data-model.md](data-model.md), [contracts/api.md](contracts/api.md).
