# Quickstart: Validating Optional Translations of Lesson Page Texts

The contract details are in [contracts/api.md](./contracts/api.md) and the data rules in [data-model.md](./data-model.md).

## Prerequisites

- PostgreSQL 18 with `kuky_dev`, and Mailpit (see `CLAUDE.md` → Local dev setup).
- Back end: `./gradlew bootRun --args='--spring.profiles.active=local'` in `back-end/` (Flyway applies `V61`), running on `:8081`.
- Front end: `npm run dev` in `front-end/`, running on `:8080`.
- The teacher account (promoted to `ADMIN` by `AdminBootstrap`), plus a lesson with two regular pages and one theory lesson.

## Automated checks

```powershell
cd back-end; ./gradlew test --tests "*TranslationsTest" --tests "*PageBlockPublicTranslationsTest"
```

```powershell
cd front-end; npm run lint; npm run build
```

`LessonTextTranslationsIntegrationTest` runs in CI against a throwaway Postgres (skipped locally).

## Scenario 1: teacher writes translations (User Story 2)

1. Open `/panel` → Lecciones → **Páginas** → **Edit** on page 1.
2. In the page details, open **Traducciones** under the subtitle. Write a Rumano version and save. Reload the builder: it is kept, and the collapsed header shows "RO".
3. Add a text block with a bold word. In its **Traducciones**, write an Inglés version with a list, then save. The block card shows "EN".
4. Add a choice activity with an instruction and an explanation. Translate both into Rumano and save.
5. Add a flip card with label "Pista" and back text "el cielo". Translate the label into Inglés.
6. Empty the subtitle and try to save. A warning says its translations will be removed; confirm. Reopen: there is no subtitle and no subtitle translation, and **Traducciones** is disabled with a hint.
7. Paste a 301-character Romanian explanation. Expect the field's counter to stop it; via the API, expect 422.

**Expected**: the page shows **Cambios sin publicar** after each save.

## Scenario 2: preview (FR-004, FR-005a)

1. Click **Vista previa**. The flag drop-down appears in the title line, before the X.
2. Switch to Română and then English, and confirm the draft translations show. Answer the activity correctly and confirm the explanation appears in the selected language.

## Scenario 3: learner switches language (User Story 1)

1. **Publicar**. Open `/lecciones/{id}` signed out.
2. The drop-down shows the Spanish flag. Open it: Español, Română and English are listed with flags and names. Check it on Windows too: SVG flags, not letters.
3. Type something in a text box and turn the flip card. Choose Română: the subtitle and the activity instruction change, and the text block stays Spanish (it has only English). Typed text and the turned card are still there.
4. Choose English: the text block shows the English list, the flip-card label shows "Hint", and the subtitle returns to Spanish (no English subtitle).
5. Use only the keyboard: Tab to the drop-down, Enter, arrows, Enter. A screen reader announces "Idioma del texto: English", and translated paragraphs carry `lang="en"`.

## Scenario 4: lifetime of the choice (FR-010)

1. With English selected, go to page 2 of the same lesson (with no translations). There is no drop-down and everything is Spanish.
2. Go back to page 1: English is still applied.
3. Continuar to the next lesson: Spanish. Reload page 1 of the first lesson: Spanish.

## Scenario 5: secrecy (User Story 3, FR-008, SC-005)

1. On the public page, inspect the network response of `GET /api/v1/lessons/{id}`. The activity has `translations.ro.prompt` and **no** `explanation` in any language.
2. Answer wrongly: the response has no `explanationTranslations`. Answer correctly: `explanationTranslations.ro` is present, and the explanation shows in Romanian. Switch to Español: it shows in Spanish without a new request.

## Scenario 6: draft/publish and hidden blocks

1. Change the Romanian subtitle without publishing. The public page still shows the old translation. **Descartar cambios** restores it in the builder.
2. Make the only translated block an incomplete flip card (empty back), or a non-playable activity, and publish. The public page shows no drop-down.

## Scenario 7: theory lesson and phone

1. On a theory lesson, translate a text block and publish. The drop-down appears in the lesson title line, and the switch works on the single scrollable page.
2. Emulate the mobile preset: the flag button, the mute toggle and the X fit on one line.
