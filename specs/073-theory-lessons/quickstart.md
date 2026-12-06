# Quickstart: validating Theory Lessons

## Prerequisites
- Back-end: `./gradlew bootRun --args='--spring.profiles.active=local'` (in `back-end/`), Postgres and Mailpit up (see CLAUDE.md).
- Front-end: `npm run dev` (in `front-end/`) → http://localhost:8080
- Signed in as the teacher (account matching `app.scheduling.teacher-email`); at least one course unit exists.

## Scenarios

1. **Create** (US1): `/panel` → Lecciones → new lesson, pick a unit, type **Teoría**. Expect: listed with a Teoría marker; **Páginas** shows exactly one page, with no *Nueva página* and no delete.
2. **Default stays regular**: create a lesson without choosing a type → regular, all page controls as before.
3. **Build content** (US2): open the theory page (Edit). Expect add buttons only for text, image, group (and, inside a group, text/image). Add ~30 mixed blocks; reload; order preserved.
4. **API refusal** (SC-004): with the admin cookie, `POST /api/v1/admin/lesson-pages/{pageId}/blocks` with `{"type":"BUTTON",...}` → 422; `POST /admin/lessons/{id}/pages` → 409 `THEORY_LESSON_SINGLE_PAGE`; `DELETE` of the page → 409.
5. **Read** (US3): signed out, open `/unidades/{id}` → theory lesson shows the **Teoría** badge (US4) → open it: one long page, no "Página X de N"/prev/next/jump, back link to the unit. Check desktop and a 375 px viewport: rows stack, no horizontal scroll. `?pagina=3` loads and URL is corrected.
6. **Empty page**: a new theory lesson with no blocks shows title, description and "no content yet".
7. **Regression** (SC-005): an existing regular lesson with activities still paginates and plays as before.
8. **Move**: move a theory lesson to another unit → still theory with content.

## Automated
`./gradlew test` — `TheoryBlocksTest` (pure) runs locally; `TheoryLessonIntegrationTest` runs in CI against Postgres. Front-end: `npm run lint && npm run build`.
