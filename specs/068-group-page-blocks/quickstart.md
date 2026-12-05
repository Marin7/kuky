# Quickstart: validating Group Blocks

Prerequisites: PostgreSQL + Mailpit as in `CLAUDE.md`; a lesson with at least one page; teacher account (`app.scheduling.teacher-email`).

```powershell
# back-end/
./gradlew bootRun --args='--spring.profiles.active=local'
# front-end/
npm run dev
```

## Automated

- `./gradlew test` — `PageLayoutTest` (pure) runs locally; `GroupBlockIntegrationTest` runs in CI against Postgres (skipped locally).
- `npm run lint`, `npm run build`, and the pure layout tests for `lib/pageLayout.ts`.

## Manual (browser, per constitution)

1. `/panel` → Lecciones → **Páginas** → **Edit** a page to open `/panel/paginas/{pageId}`.
2. **Añadir grupo**: an empty framed group "Grupo · 0/10" appears as its own row.
3. In the group add several elements (text, image, text box, button…) → the header counts "Grupo · n/10"; at 10 the add options are disabled and an attempt shows a clear message (US1-7). Place two elements side by side inside the group (drag beside one, or the join-row buttons) and try a third in the same row → refused.
4. Drag a top-level block into the group (and out again); repeat with the move buttons; try an 11th element and a group into a group → refused, layout unchanged (US1-3/4/7/8).
5. Reorder inside the group, reload the builder → same order (US1-5, SC-002).
6. Move the group beside another block; its children travel with it (FR-008).
7. **Desagrupar** → elements become top-level rows in order at the group's place (US1-9a). **Eliminar** on a group → confirmation states the count; confirm → all gone.
8. Open `/lecciones/{lessonId}` signed out, desktop and phone width: framed group with children stacked in order, typing in a grouped text box works, an empty group shows nothing, no horizontal scroll (US2, SC-005).
9. A page without groups looks identical to before (SC-004).
10. As a student/visitor, group create/arrange/delete calls return 401/403 (FR-011).

See [contracts/api.md](contracts/api.md) and [data-model.md](data-model.md) for exact shapes.
