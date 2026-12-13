# Quickstart: validate the Classify activity (spec 087)

## Prerequisites

- Local Postgres (`kuky_dev`) and Mailpit as in `CLAUDE.md`.
- Back-end: `cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'` (applies `V65__classify_blocks.sql`).
- Front-end: `cd front-end && npm run dev` → http://localhost:8080. Sign in as the teacher (ADMIN).

## Automated checks

- `cd back-end && ./gradlew test` — `ClassifyContentTest` (normalize, limits, `without`, problems/playable incl. item inside a category and identical items across categories, check, reveal, reading order) runs locally; `ClassifyBlockIntegrationTest` runs in CI against Postgres.
- `cd front-end && npm run lint && npm run build`.

## Scenario 1 — build (US1)

1. Regular lesson → Páginas → Edit a page. Add a group with a text "Masculino" and an empty group; add 6 word buttons in a row outside the groups (`libro`, `mesa`, `perro`, `casa`, `coche`, `flor`).
2. **Añadir actividad de clasificar**: link both groups as categories (second shows as "Categoría 2"), link the 6 buttons, pick a category for each, instruction + explanation, save. Groups show **Categoría N …**, buttons **Elemento …**.
3. Try linking a group or button already used by another activity → not offered. API: link a TEXT_INPUT as a category or a GROUP as an item → 422; 7 categories or 11 items → 409.
4. Leave one item unassigned → card lists it and the activity is absent from the public page. Move a button into the "Masculino" group → card warns "item inside a category". Two buttons "la" in different categories → warning.
5. Delete the empty group → it leaves the activity, its items show "sin categoría". Ungroup "Masculino" → same. Delete an item → it leaves the activity.
6. Theory lesson and inside a group → no add button; layout API with CLASSIFY in a group → 422.

## Scenario 2 — play (US2)

1. Publish, open `/lecciones/{id}` signed out. Both category groups are visible (the empty one as an empty frame with "Suelta aquí"); buttons in their row.
2. Inspect `GET /api/v1/lessons/{id}` → CLASSIFY content has only `prompt`, `categoryIds`, `itemIds`; no `items`, no `explanation`.
3. Drag `libro` into "Masculino" → it appears inside the frame after the heading; its place in the row shows a faded outline. Drag it to the other group → moves; drag it onto its outline → back.
4. Keyboard: Tab to `mesa`, Enter, Tab to a group, Enter → placed; screen reader announces item, category and count. Escape clears a selection.
5. Comprobar disabled until all placed. Wrong check → per-item marks; three wrong checks → **Mostrar respuesta** places all and locks. Right → explanation, locked. Reload → everything unplaced.
6. Slide page: drag overlay follows the pointer at the slide's scale; phone width: frames stack, items still placeable.

## Scenario 3 — completion (US3)

Signed in as a student: Continuar disabled; the bottom button reads **Comprobar** (enabled once every item is placed) and checks the classify activity together with other check-step activities; Continuar enables once right or revealed.

## Scenario 4 — preview (US4)

Builder try-it and **Vista previa** behave like the public page; an unpublished change is not visible on `/lecciones/{id}` until Publicar.

## Regression

Pages with ordinary (unlinked) groups — including empty ones, which stay invisible — and with matching, sort, drag-and-drop, multi-blank, fill-in and button activities behave as before.
