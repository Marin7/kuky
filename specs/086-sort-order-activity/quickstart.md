# Quickstart: validate the Sort activity (spec 086)

## Prerequisites

- Local Postgres (`kuky_dev`) and Mailpit as in `CLAUDE.md`.
- Back-end: `cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'` (applies `V64__sort_blocks.sql`).
- Front-end: `cd front-end && npm run dev` → http://localhost:8080. Sign in as the teacher (ADMIN).

## Automated checks

- `cd back-end && ./gradlew test` — `SortContentTest` (normalize, keys, playable, shuffle never correct, check incl. duplicates, reveal) runs locally; `SortBlockIntegrationTest` runs in CI against Postgres.
- `cd front-end && npm run lint && npm run build`.

## Scenario 1 — build (US1)

1. Regular lesson → Páginas → Edit a page. Add 4 buttons in one row: `Yo`, `me`, `llamo`, `Ana`; add a group with 3 images.
2. **Añadir actividad de ordenar**: link the 4 buttons, order them Yo/me/llamo/Ana, instruction + explanation, save. Each button shows **Posición N …**.
3. Add a second sort linking the 3 images. Try linking a button of the first sort → not offered.
4. Reload the builder → links and order kept. Delete `Ana` → it disappears from the activity; the card says what is missing only if under 2.
5. Try the activity in a group and on a theory lesson → no add button; layout API with SORT in a group → 422.

## Scenario 2 — play (US2)

1. Publish, open `/lecciones/{id}` signed out. The four buttons sit in the same row, in a different order; images in the group shuffled among their places. Reload several times → order changes, never correct.
2. Inspect the `GET /api/v1/lessons/{id}` response → no `itemIds`, no `explanation`; the SORT content has only `prompt` and `slotIds`.
3. Drag one button onto another → they swap. With keyboard: Tab to a word, Enter, Tab to another, Enter → swap; screen reader announces "Posición 2 de 4".
4. Comprobar with a wrong order → per-slot marks; three wrong checks → **Mostrar respuesta** fixes and locks. Correct order → explanation, locked.
5. With two identical "la" buttons, swapping them still counts as correct.
6. Slide page: the drag overlay follows the pointer at the slide's scale.

## Scenario 3 — completion (US3)

Signed in as a student: Continuar disabled; the bottom button reads **Comprobar** and checks the sort together with other check-step activities; Continuar enables once correct or revealed.

## Scenario 4 — preview (US4)

Builder try-it and **Vista previa** behave like the public page; an unpublished change is not visible on `/lecciones/{id}` until Publicar.

## Regression

Pages with matching, drag-and-drop, multi-blank, fill-in and button activities behave as before.
