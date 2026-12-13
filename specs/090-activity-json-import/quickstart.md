# Quickstart: validating the activity importer

## Prerequisites

- Local PostgreSQL and Mailpit, as described in `CLAUDE.md`.
- Back end running: `./gradlew bootRun --args='--spring.profiles.active=local'` (in `back-end/`).
- Front end running: `npm run dev` (in `front-end/`), at http://localhost:8080.
- Signed in as the teacher account (ADMIN).
- One **regular** lesson with a page, and one **theory** lesson.

## Automated checks

- `./gradlew test`:
  - `ActivityImportTest` (pure): parsing, fences, size, version, references, default layouts, problem paths.
  - `ActivityImportIntegrationTest` (CI Postgres): each of the eight resource examples imports and is playable; an invalid document writes nothing; theory page refused; block limit; the dry run writes nothing; existing blocks keep their places.
- `npm run lint` and `npm run build` in `front-end/`.

## Manual scenarios (browser)

1. **Instructions**: in `/panel/paginas/{pageId}`, open **Importar actividad** and use **Copiar instrucciones para Claude**. The clipboard holds the format and eight examples; the limits match [contracts/import-format.md](contracts/import-format.md).
2. **Import each kind**: paste each example from the instructions and press **Revisar**. The summary shows the kind, the instruction, the block count and the answer key. Press **Crear**. The blocks appear at the end of the page in the default arrangement, the activity card reports nothing missing, and **Vista previa** plays it. The page status reads **Cambios sin publicar**, or still **Borrador**.
3. **Explicit layout**: import a MULTI_BLANK whose `layout.rows` puts text, a box and text in one row. That row appears exactly as given.
4. **Broken document**: paste JSON with three mistakes (an unknown reference, a label of 41 characters, a QUESTION without `correct`). All three problems are listed with their paths, the page is unchanged, and the text stays in the box. Fix the mistakes and import.
5. **Not JSON**: paste prose. The dialog reports invalid JSON with line and column.
6. **Code fence**: paste the JSON wrapped in ```json … ```. It imports.
7. **Two activities**: paste `[ {…}, {…} ]`. The dialog says "Pega una sola actividad cada vez."
8. **Theory page**: the **Importar actividad** button is not shown.
9. **Block limit**: on a page with 95 blocks, import an example that needs more than 5. The import is refused and nothing is created.
10. **Learner view**: publish the page and open `/lecciones/{id}` signed out. The imported activity behaves exactly like a hand-made one.
