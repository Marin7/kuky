# Quickstart: validating the Matching Block

**Prereqs**: local Postgres + Mailpit per CLAUDE.md; back-end `./gradlew bootRun --args='--spring.profiles.active=local'` (applies V56); `npm run dev` in `front-end/`; the teacher account; a **regular** lesson with a page.

## 1. Authoring (US1)
1. `/panel` → Lecciones → Páginas → Edit a page. Add 3 buttons (Spanish words), 2 buttons and 1 text block and 1 image (translations/pictures); arrange them in rows/a group.
2. Click **Añadir actividad de emparejar**. Expect an empty draft and its editor.
3. Link the 3 buttons as left items and the 4 others as right items; choose each left item's correct right item. Save; reload: persisted.
4. Try choosing the same right item for two left items → blocked/refused. Link a block already used by another activity → refused.
5. Delete a linked right item → the pair disappears; the card says what is missing.
6. Try moving the activity into a group → not allowed. Open a theory lesson page → no add button.

## 2. Visitor (US2)
1. Open `/lecciones/{id}` signed out. Click a left item, then a right item → numbered/coloured pair; click a paired item → unpaired. **Comprobar** is disabled until all lefts are paired.
2. Pair one wrongly, **Comprobar** → wrong pair flagged, right pairs marked, no explanation. Fix → success, explanation, pairs locked. Reload → reset.
3. Network tab: `GET /api/v1/lessons/{id}` content is `{prompt, leftIds, rightIds}` only.
4. Three wrong checks → **Mostrar respuesta** appears; click → all pairs shown, explanation, locked.
5. Keyboard only: Tab to items, Enter/Space selects/pairs, Escape clears selection; a screen reader announces item and pairing.
6. Unplayable activity (leave a left item unpaired via API): hidden; its blocks are ordinary; `POST …/check` → 404.

## 3. Preview (US3)
The builder card's try-it preview behaves like step 2 (local check); an incomplete activity lists what is missing.

## 4. Automated
- `./gradlew test --tests '*MatchingContentTest' --tests '*PageBlockPublicContentTest' --tests '*PageLayoutTest' --tests '*TheoryBlocksTest'`
- `MatchingBlockIntegrationTest` runs in CI (Postgres service).
- `npm run lint` and `npm run build` in `front-end/`.

Regression: homework MATCHING, other activities and pages without the block behave as before.
