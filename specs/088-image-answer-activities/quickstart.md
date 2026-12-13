# Quickstart: validating image answers for choice activities

## Prerequisites

- Local Postgres `kuky_dev` and Mailpit as in `CLAUDE.md`.
- Back-end: `cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'` (→ :8081).
- Front-end: `cd front-end && npm run dev` (→ :8080).
- An admin account (the `app.scheduling.teacher-email` account) and a student/user account.
- At least 4 pictures in the lesson image library (upload through the builder's **Añadir imagen** picker).

## Automated checks

```bash
cd back-end && ./gradlew test        # unit tests (ActivityContentTest …) run locally; integration tests run in CI
cd front-end && npm run lint && npm run build
```

Integration coverage expected in CI (`ActivityBlockIntegrationTest`): see contracts/api.md tables 1–3.

## Manual scenario A — teacher builds a picture question (Story 2)

1. `/panel` → Lecciones → a REGULAR lesson → **Páginas** → **Edit** a page.
2. Add four images (one inside a group, two side by side in a row) and one button.
3. **Añadir actividad**; prompt "¿Cuál es la manzana?".
4. In the answer picker: images appear with a thumbnail and their alt text (decorative ones as "Imagen"); link three images and the button; reorder; mark the apple image correct; save.
   - Expected: saved; each linked image card shows **Respuesta de una actividad** naming the activity; the activity card lists the answers with thumbnails; trying a fifth link is not possible.
5. Try-it preview: click a wrong image → red ring; click the apple → green ring, explanation, all answers locked.
6. Open a second activity (e.g. matching): the linked images are not offered there.

## Manual scenario B — student answers (Story 1)

1. **Publicar** the page; open `/lecciones/{lessonId}?pagina=N` signed in as the student.
2. Linked images show a hover/focus style; unlinked images do not and cannot be tabbed to.
3. Tab to a wrong image, press Space → red ring + icon, wrong feedback; press Enter on the apple → green ring, explanation, every answer locked; Continuar enabled.
4. Screen reader / accessibility tree (`read_page`): each image answer is a button named by its alt text, a decorative one "Respuesta N".
5. Switch the page to **Diapositiva**, publish, reload: same behaviour on the slide.
6. Network: `POST /api/v1/lesson-page-blocks/{activityId}/check` sends `{"answerId": …}`; `GET /api/v1/lessons/{id}` shows `activityId` on the image blocks and no `correctButtonId`/`answerIds`/`explanation` anywhere.
7. In DevTools block the image request (or edit a linked decorative image's file URL): the answer shows a bordered "Respuesta N" placeholder that can still be clicked and checked.

## Manual scenario C — cleanup (Story 3)

1. In the builder delete the image marked correct → the activity shows no correct answer and "what is missing"; after publish the activity is gone from the lesson, its images ordinary.
2. Delete a group containing a linked image → removed from the activity.
3. Delete the activity → images stay as ordinary images.
4. In the image library try to delete a picture used by a linked image → refused (in use).

## Compatibility

- `curl -X POST :8081/api/v1/lesson-page-blocks/{activityId}/check -H 'Content-Type: application/json' -d '{"buttonId":"<button>"}'` still answers 200.
- Existing button-only activities behave exactly as before.
