# Quickstart: validating the true/false activity

Prerequisites: PostgreSQL + Mailpit as in `CLAUDE.md`; back-end `./gradlew bootRun --args='--spring.profiles.active=local'`; front-end `npm run dev`; a lesson with a page; signed in as the teacher (admin).

## Automated

- `cd back-end && ./gradlew test` — runs `TrueFalseContentTest` (limits; `correct` null/true/false handling; matching), `PageBlockPublicContentTest`, `PageLayoutTest`. `TrueFalseBlockIntegrationTest` runs in CI only.
- `cd front-end && npm run lint` and the type check.

## Manual (browser)

1. Panel → Lecciones → Páginas → Edit a page. Click **Añadir actividad verdadero/falso**; it appears as its own row with a "not visible to visitors yet" notice (no correct value chosen).
2. Edit: statement `Madrid es la capital de España`, mark **Verdadero**, explanation `Es la capital desde 1561.` Reload: persisted. Preview: Verdadero → correct; Falso → incorrect.
3. Try invalid input: empty statement, 301-character statement → refused with a message, nothing changed. Drag it beside another block; try dropping it into a group (not allowed).
4. Signed out, open `/lecciones/{id}?pagina=N`: statement + two buttons. Falso → Incorrecto (still choosable, no explanation); Verdadero → Correcto, buttons locked, explanation shown. Reload: reset. Switch the site language to Romanian: buttons read Adevărat / Fals.
5. Network tab: the lesson JSON for the block contains only `{prompt}`; a wrong check response is `{"correct":false}`.
6. Back in the builder, clear the correct value (edit refuses; use a fresh draft instead): a draft block is invisible to visitors and `check` returns 404. Phone width: no horizontal scroll.
7. Regression: homework true/false questions and existing activities still work.

Contracts: [contracts/api.md](contracts/api.md). Model: [data-model.md](data-model.md).
