# Quickstart: validating the fill-in-the-answer activity

Prerequisites: PostgreSQL + Mailpit as in `CLAUDE.md`; back-end `./gradlew bootRun --args='--spring.profiles.active=local'`; front-end `npm run dev`; a lesson with a page; signed in as the teacher (admin).

## Automated

- `cd back-end && ./gradlew test` — runs `FillAnswerContentTest` (limits, dedupe, matching vectors: `"Soy"`, `"  soy "`, `"SOY"` match `soy`; `"está"` ≠ `"esta"`; NFC/NFD é equal), `PageBlockPublicContentTest`, `PageLayoutTest`. `FillAnswerBlockIntegrationTest` runs in CI only.
- `cd front-end && npm run lint` and the type check.

## Manual (browser)

1. Panel → Lecciones → Páginas → Edit a page. Click **Añadir actividad de completar**; it appears as its own row with a "not visible to visitors yet" notice.
2. Edit: question `Yo ___ estudiante`, answers `soy` (+ `SOY ` — saved once), explanation `Verbo ser.` Reload: persisted. Preview: type `Soy` → Correcto; `estoy` → Incorrecto.
3. Try invalid input: empty question, 6 answers, 101-character answer → refused with a message, nothing changed. Drag it beside another block; try dropping it into a group (not allowed).
4. Signed out, open `/lecciones/{id}?pagina=N`: the box sits where `___` is; Comprobar with an empty box shows a hint; `estoy` ×3 → Incorrecto each, then **Mostrar respuesta** appears; `  SOY ` → Correcto, locked, explanation shown. Reload: reset.
5. Network tab: the lesson JSON for the block contains only `{prompt}`; wrong check responses are `{"correct":false}`; reveal returns `soy` + explanation.
6. Remove all answers in the builder: the block disappears for visitors and `check`/`reveal` return 404. Phone width: no horizontal scroll.

Contracts: [contracts/api.md](contracts/api.md). Model: [data-model.md](data-model.md).
