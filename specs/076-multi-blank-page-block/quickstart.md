# Quickstart: validating the Multi-Blank Block

**Prereqs**: local Postgres + Mailpit per CLAUDE.md; back-end `./gradlew bootRun --args='--spring.profiles.active=local'` (applies V55); `npm run dev` in `front-end/`; an admin account (the teacher email) and a regular lesson with a page.

## 1. Authoring (US1)
1. Sign in as admin → `/panel` → Lecciones → Páginas → Edit a page of a **regular** lesson.
2. Click **Añadir actividad de huecos**. Expect an empty block and its editor.
3. Passage `Yo ___ de Madrid y tú ___ de Bucarest.`; gap 1 answers `soy`; gap 2 answers `eres`, `ere`. Save. Reload: values persist.
4. Add a third `___` without answers → save refused with a message. Add 11 gaps → refused.
5. Move the block beside another block (row of 2); try to drop it into a group → not allowed.
6. Open a **theory** lesson's page → the add button is absent.

## 2. Visitor (US2)
1. Open `/lecciones/{id}` signed out. Expect inline inputs at each gap.
2. Leave one empty, fill one wrong, **Comprobar** → per-gap marks, no explanation.
3. Fix; check → success + explanation, inputs locked. Reload → reset.
4. Network tab / `GET /api/v1/lessons/{id}`: block content is `{prompt}` only (no answers/explanation).
5. Case/space check: `  SOY ` is right; `soý` is wrong.
6. Block with a gap lacking answers (set via API): hidden from the public page; `POST …/check` → 404.

## 3. Preview (US3)
In the builder card, type in the try-it preview and check → same feedback as step 2; incomplete block lists what is missing.

## 4. Automated
- `./gradlew test --tests '*MultiBlankContentTest' --tests '*PageBlockPublicContentTest' --tests '*PageLayoutTest' --tests '*TheoryBlocksTest'`
- Integration test `MultiBlankBlockIntegrationTest` runs in CI (Postgres service).
- `npm run lint` and `npm run build` in `front-end/`.

Regression: a homework with a MULTI_BLANK question and a FILL_ANSWER block behave as before.
