# Quickstart: validate the Find the Errors activity (spec 089)

## Prerequisites

- Local Postgres (`kuky_dev`) and Mailpit as in `CLAUDE.md`.
- Back-end: `cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'` (applies `V66__find_errors_blocks.sql`).
- Front-end: `cd front-end && npm run dev` → http://localhost:8080. Sign in as the teacher (ADMIN).

## Automated checks

- `cd back-end && ./gradlew test` — `FindErrorsContentTest` (normalize incl. correction rules and limits, without, playable, check incl. duplicate labels and the 422 cases, corrections, public view) runs locally; `FindErrorsBlockIntegrationTest` runs in CI against Postgres.
- `cd front-end && npm run lint && npm run build`.

## Scenario 1 — build (US1)

1. Regular lesson → Páginas → Edit a page. Add buttons in one row: `Yo`, `tiene`, `veinte`, `año`; a text block "Ella es de Madrid." and a group with 2 images.
2. **Añadir actividad de encontrar errores**: link the 4 buttons, the text block and one image; mark `tiene` (correction "tengo") and `año` (correction "años") as errors; instruction + explanation; save. Linked blocks show the badge, the wrong ones with "· error".
3. Try to link a block of another activity → not offered. Uncheck "Es un error" on `año` → its correction clears.
4. Reload the builder → links, marks and corrections kept. Delete `tiene` → it disappears from the activity. Unmark every error → the card says "marca al menos un error" and the activity is hidden from learners.
5. Theory lesson / inside a group → no add button; layout API with the activity in a group → 422.

## Scenario 2 — play (US2)

1. Publish, open `/lecciones/{id}` signed out. Blocks stand where placed; the activity says 2 errors.
2. Inspect `GET /api/v1/lessons/{id}` → the activity has only `prompt`, `errorCount`, `itemIds` (reading order); no `items`, `wrong`, `correction`, `explanation`.
3. Click `tiene` → marked; click again → unmarked. Mark `tiene` and `Yo`; click `veinte` → not marked, hint "Desmarca uno primero". Comprobar enabled only with 2 marks.
4. Comprobar → `tiene` ✓, `Yo` ✗, nothing shown on `año`. Fix the marks → right, corrections "tengo"/"años" beside the blocks, explanation, locked.
5. Reload, three wrong checks → **Mostrar respuesta** marks both errors with corrections and locks.
6. Keyboard only: Tab to an item, Enter/Space toggles, screen reader announces pressed state. A text item with a link does not navigate. A button with audio still plays it.
7. Two `es` buttons, only the second marked wrong: marking the first is judged wrong.
8. Slide page and items inside a group behave the same.

## Scenario 3 — completion (US3)

Signed in as a student: Continuar disabled; the bottom button reads **Comprobar** (greyed out until the marks equal the error count), checks this activity together with the others; Continuar enables once right or revealed.

## Scenario 4 — preview (US4)

Builder try-it and **Vista previa** behave like the public page; an unpublished change is not visible on `/lecciones/{id}` until Publicar.

## Regression

Pages with sort, classify, matching, drag-and-drop, multi-blank, fill-in and answer activities behave as before; homework "spot the wrong words" is unchanged.
