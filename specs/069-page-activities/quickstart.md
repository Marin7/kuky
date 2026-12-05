# Quickstart: validating Lesson Page Activities

Prerequisites: local PostgreSQL + back-end (`local` profile, restarted so V46 applies), `npm run dev` in `front-end/`, an ADMIN account, a lesson with a page. See `CLAUDE.md`.

## 1. Unit tests (no DB)

```powershell
cd back-end; ./gradlew test --tests "*ActivityContentTest" --tests "*PageBlockPublicContentTest" --tests "*PageLayoutTest"
```

## 2. Teacher flow (`/panel/paginas/{pageId}`)

1. Add a text block and an image, then **Añadir actividad** → a framed "Actividad · 0/4 respuestas" appears last, its question in edit mode, with the notice that students cannot see it yet. (US1-1)
2. Save the question, click **Añadir respuesta** three times, rename the buttons *perro / gato / pájaro* (color/size as you like); the 5th answer is refused. (US1-2)
3. Mark *perro* correct → tagged "Correcta", notice turns into "Visible para los alumnos". (US1-3)
4. Move answers up/down; delete *perro* → the correct mark disappears and the notice returns. (US1-4)
5. Re-mark a correct answer, open **Probar la actividad** and click: right/wrong shows, no network request. (US1-5)
6. Blank question / 301 characters → clear error. (US1-6)
7. Drag the activity beside another block, delete it with confirmation; try to drop it into a group → not offered. (US1-7)

## 3. Visitor flow (signed out, `/lecciones/{lessonId}?pagina=N`)

1. The activity shows the question and the teacher's buttons. Click a wrong one → "Incorrecto", others still clickable. (US2-2)
2. Click the right one → "Correcto", all locked, explanation shown (never after a wrong click). (US2-3)
3. Reload → reset. (SC-006)
4. Network tab: the lesson `GET` has no `correctButtonId`/`explanation`; each click is one `POST …/check` returning only `{correct}` (+ `explanation` when right). (US2-4)
5. As teacher remove the correct mark (or keep one answer) → the activity disappears for visitors. (US2-5)
6. Stop the back-end, click → retry message. (US2-6)
7. Phone width → answers wrap, no horizontal scroll; keyboard Tab/Enter works. (US2-8/9)
8. A page without activities is unchanged. (US2-10)

## 4. API / authorization (integration tests, CI)

`ActivityBlockIntegrationTest`: create/answers/limit (`ACTIVITY_FULL`), only buttons inside, correct must be a child, deleting/moving the correct one clears it, layout reorder, ungroup refused, student/signed-out refused, public view hides answer/explanation and incomplete activities, check right/wrong/invalid/404, no writes.

## 5. Migration

On a database that has a V45 `CHOICE_QUESTION` row, V46 turns it into an activity with one button per option and the right button marked correct.
