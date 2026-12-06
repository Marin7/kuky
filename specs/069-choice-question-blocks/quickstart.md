# Quickstart: validating Lesson Page Choice Questions

Prerequisites: local PostgreSQL + back-end (`local` profile), `npm run dev` in `front-end/`, an ADMIN account, a lesson with a page. See `CLAUDE.md`.

## 1. Unit tests (no DB)

```powershell
cd back-end; ./gradlew test --tests "*ChoiceQuestionContentTest"
```

Expected: trimming, control-char removal, 2–4 options, duplicate options rejected, length limits, `correctIndex` range, extra keys dropped, `publicContent()` omits `correctIndex` for questions and leaves other types untouched.

## 2. Teacher flow (`/panel/paginas/{pageId}`)

1. Add a text block and an image, then click **Añadir pregunta** → block appears last, in the editor, preview shows 2 options. (US1-1)
2. Edit the question, add a third option, mark option 1 correct → preview updates; click options in the preview → right/wrong shows, no network request. (US1-2, US1-8)
3. Save, reload → persisted. (US1-3)
4. Blank option / 5 options / duplicate options → clear error. (US1-4)
5. Drag beside the image; move into a group; delete with confirmation. (US1-5)

## 3. Visitor flow (signed out, `/lecciones/{lessonId}?pagina=N`)

1. Question appears with buttons. Click a wrong option → "Incorrecto", others still clickable. (US2-2)
2. Click another wrong, then the right one → "Correcto", all locked, right one highlighted. (US2-3/4)
3. Reload → reset. (SC-005)
4. Network tab: `GET /api/v1/lessons/{id}` response has no `correctIndex` (also for a question inside a group); each click makes one `POST …/check` returning only `{correct}`. (US2-5, FR-007)
5. Stop the back-end, click → retry message, question still unanswered. (US2-6)
6. Two questions on one page → independent. Phone width, question in a 3-block row → fits. Keyboard Tab/Enter works; screen reader announces the result. (US2-7/8/9)
7. A page without questions is unchanged. (US2-10)

## 4. API / authorization (integration tests, CI)

Create/edit as ADMIN (admin response has `correctIndex`); 422 for invalid content; 409 at the block limit; 401/403 for signed-out and STUDENT writes; public lesson JSON has no `correctIndex` (top level and group child); `check` returns `true`/`false` for right/wrong, 422 for out-of-range or missing index, 404 for a non-question or unknown block, works signed out, and leaves the database unchanged.
