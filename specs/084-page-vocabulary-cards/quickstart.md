# Quickstart: validating Page Vocabulary Cards

## Prerequisites

- Local Postgres `kuky_dev`, Mailpit (see `CLAUDE.md` → Local dev setup).
- Back end: `cd back-end; ./gradlew bootRun --args='--spring.profiles.active=local'`. Flyway applies `V62__page_vocabulary.sql` on start.
- Front end: `cd front-end; npm run dev` → http://localhost:8080.
- Sign in as the teacher (ADMIN). A lesson with at least two published pages, ideally one that had spec-082 translations, and a theory lesson.

## Automated checks

- `cd back-end; ./gradlew test`: `VocabularyTest` runs locally; `PageVocabularyIntegrationTest` and the adjusted lesson tests run in CI.
- `cd front-end; npm run lint; npm run build`.

## Scenarios

1. **Old translations gone (Story 3)**: open a page that had spec-082 translations at `/lecciones/{id}`. Check that there is no flag drop-down in the title line and that every text is Spanish. In the builder, open the page details, a text block, a flip card and an activity editor, and check that none has **Traducciones** and no card shows "RO · EN". Answer an activity correctly and check that the explanation is Spanish and the check response has no `explanationTranslations`.
2. **Add words (Story 2)**:
   1. In `/panel/paginas/{pageId}`, scroll to **Vocabulario**.
   2. Add *el pasillo* / *hol* / *hallway*, *la cocina* / *bucătărie* / (empty) and *el baño* / (empty) / *bathroom*, saving each row. After each save, check that the page status turns **Cambios sin publicar**.
   3. Reload and check that all three are kept in order.
3. **Validation**:
   - Try a row with only Spanish: **Guardar** is disabled with a hint, and the API (sent by hand) answers 422.
   - Try *El Pasillo* again and check that it is refused as a duplicate.
   - Fill up to 20 words and check that **Añadir palabra** is disabled with the limit message.
   - Type 61 characters and check that the input stops at 60.
4. **Inline editing**:
   - Edit a row without saving and try to leave the builder: the leave-page guard asks.
   - Check that **Publicar** is disabled while the row is dirty.
   - Cancel the edit. Move a word up/down and reload to confirm the order.
   - Delete a word: a confirmation is asked, then the word is gone.
5. **Draft/publish**: before publishing, the public page shows the old list or none. Open **Vista previa** and check that the draft list shows with working cards. Click **Publicar** and the public page shows it. Change a word, then **Descartar cambios**: the builder shows the published list again.
6. **Learner view (Story 1)**:
   1. Open the public page signed out. Below the content there is a collapsed **Vocabulario (3)** toggle.
   2. Open it and check the order. *el pasillo* has a Romanian and a US flag card, *la cocina* only Romanian, and *el baño* only US.
   3. Click the RO card of *el pasillo*: it flips to *hol*. Click again: it shows the flag.
   4. Use Tab and Enter/Space on cards and on the toggle, and check that a screen reader announces "Traducción al rumano de «el pasillo»" with its pressed state.
7. **Reset**: turn a card, go to the next page and back. Check that the section is collapsed and the cards are face down. Reload and check the same.
8. **No vocabulary**: a page without words shows no toggle and looks as before.
9. **Theory lesson**: add words to a theory page and check that the toggle sits at the end of the single scrollable page.
10. **Independence**: on a page with activities, turning cards does not enable **Continuar**, and audio and progress are unaffected.
11. **Phone and reduced motion**: at 375 px width, rows wrap without overflow and the bottom bar stays usable. With reduced motion emulated, cards switch without animating.
