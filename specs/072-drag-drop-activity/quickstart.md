# Quickstart: Drag-and-Drop Activity

Prerequisites: Postgres + Mailpit per `CLAUDE.md`; back-end `./gradlew bootRun --args='--spring.profiles.active=local'` (Flyway applies V49); `npm run dev` in `front-end/`; a teacher account and a lesson with a page.

## 1. Unit tests (no database)
`cd back-end && ./gradlew test --tests '*DragDropContentTest' --tests '*PageBlockPublicContentTest' --tests '*PageLayoutTest'` — expect green. Integration tests (`DragDropBlockIntegrationTest`) run in CI.

## 2. Teacher builds the activity
1. Sign in as the teacher, open `/panel/paginas/{pageId}`, click **Añadir actividad de arrastrar**: a draft row appears with a "not visible yet" notice.
2. Set the text `Yo ___ estudiante y ella ___ profesora`, add chips `soy`, `es`, `eres`; tick `soy` for blank 1 and `es` for blank 2; add an explanation; save. Reload: everything persisted; the card says visitors can see it.
3. Try saving with a blank lacking an accepted chip, or 11 blanks, or an empty chip: refused with a message, nothing changes.
4. Use **Probar la actividad**: drop wrong then right chips; no network call to `/check` (DevTools).
5. Move it up/down/beside another block; try to drop it into a group (not possible); delete it with confirmation.

## 3. Visitor plays it (signed out, `/lecciones/{lessonId}?pagina=N`)
1. Text with two empty blanks and the three chips (shuffled; reload shows another order).
2. Drag `eres` into blank 1 and `es` into blank 2: **Comprobar** is disabled until both are filled; then press it → **Incorrecto**, nothing else revealed, chips still movable.
3. Fix blank 1 with `soy`, check → **¡Correcto!**, blanks lock, explanation appears. Reload → reset.
4. Repeat with the keyboard only (Tab to a chip, Space/Enter to select or pick up, then a blank) and on a phone-size/touch emulation (drag a chip by touch; page does not scroll while dragging).
5. DevTools → `GET /api/v1/lessons/{id}`: no `blanks`, no `explanation`, only `prompt`, `bank`, `bankReusable`.
6. With the API stopped, press Comprobar: a "could not check" message, chips unchanged.

## 4. Non-regression
Open a page with other block types and activities (unchanged), and a homework drag-and-drop question (unchanged).

Contracts: [contracts/api.md](contracts/api.md) · Data: [data-model.md](data-model.md)
