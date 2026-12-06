# Quickstart: Validating Draft and Publish (079)

## Prerequisites

- PostgreSQL 18 `kuky_dev` and Mailpit running (see root `CLAUDE.md` → Local dev setup).
- Back-end: `cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'`. Flyway applies `V58__page_draft_publish.sql` on start.
- Front-end: `cd front-end && npm run dev` → http://localhost:8080.
- Two browser sessions: **teacher** (the `TEACHER_EMAIL` account, ADMIN) and **student** (a STUDENT account, or signed out for the visibility checks).
- Data: one course unit with a REGULAR lesson that already has 3 pages with content, including at least one activity (e.g. a matching or fill-in activity).

## Build and static checks

```bash
cd back-end && ./gradlew build          # compiles + unit tests (integration tests run in CI)
cd front-end && npm run build && npm run lint
```

New and updated tests are listed in plan.md: `PageDraftPublishIntegrationTest`, plus updated `LessonPageIntegrationTest`, `LessonImageIntegrationTest` and the progress tests.

## Scenarios

### 1. Migration keeps everything visible (FR-016, SC-003)
1. Start the back-end on a database that has existing pages.
2. As the student, open `/lecciones/{lessonId}` and confirm every page, block and activity is shown exactly as before.
3. As the teacher, open the lesson's **Páginas** dialog: every page shows **Publicada**.

### 2. Editing a live page doesn't leak (Story 1, FR-002/005/006)
1. Teacher: open page 2 in the builder, change a paragraph, add an image, move two blocks side by side, and change the correct answer of an activity.
2. The builder header shows **Cambios sin publicar**, and so does the Páginas dialog.
3. Student: reload page 2. The old content, arrangement and correct answer still apply. Answering the activity with the *old* correct answer is accepted, and the *new* one is not.
4. Check in the network tab: `GET /api/v1/lessons/{id}` carries no draft text and no answer keys.

### 3. Publish (Story 1, FR-008/009, SC-002)
1. Teacher: press **Publicar**. The status becomes **Publicada** and the button is disabled.
2. Student: reload. All of the edits from scenario 2 appear together, and the activity now accepts the new correct answer.

### 4. Unsaved edits block publishing (FR-010)
1. Teacher: open a text block editor, type, and don't save. **Publicar** is disabled, with the "save or discard first" hint.
2. Save. **Publicar** becomes enabled.

### 5. New page stays hidden (Story 2, FR-003/005/007)
1. Teacher: in the Páginas dialog press **Nueva página**. The builder opens, and the page is **Borrador**.
2. Move it to position 2 in the dialog (the reorder is immediate).
3. Student: the lesson still shows "Página X de 3", page navigation skips it, and the lesson/unit/course progress totals are unchanged.
4. `PUT /api/v1/me/progress/pages/{newPageId}` as the student → 404.
5. Teacher: add content and **Publicar**. The student now sees 4 pages with the new one at position 2, and the totals include it.

### 6. Lesson with only draft pages (Story 2, scenarios 4–5)
1. Teacher: create a new THEORY lesson in the unit, positioned before an existing lesson with content.
2. Student: the theory lesson shows "no content yet". From the previous lesson's last page, **Continuar** skips it (`nextLessonId`).
3. Teacher: publish its page. The student sees it.

### 7. Discard (Story 4, FR-011)
1. Teacher: edit a published page (delete a block, rename the page) → **Cambios sin publicar**.
2. **Descartar cambios** → cancel: nothing changes. Then **Descartar cambios** → confirm: the builder shows the published content again and the status is **Publicada**.
3. On a **Borrador** page, **Descartar cambios** isn't shown. `POST /admin/lesson-pages/{id}/discard` returns 409 `LESSON_PAGE_NOT_PUBLISHED`.

### 8. Vista previa (FR-020)
1. Teacher: with unpublished changes, open **Vista previa** from the builder. The draft is shown in the student layout with a preview banner, and its activities can be tried against the draft answers.
2. No request goes to `/api/v1/me/progress/**`, and the status is unchanged.
3. As the student, `GET /api/v1/admin/lesson-pages/{id}/preview` → 403.

### 9. Stale visitor (R7)
1. Student: open a page with an activity and keep the tab open.
2. Teacher: delete that activity and **Publicar**.
3. Student (no reload): answer the activity. The message "Esta actividad ha cambiado. Recarga la página." appears and nothing crashes.

### 10. Images and completions (FR-019, SC-006)
1. Teacher: on a published page, delete the image block in the draft (don't publish). In the image library, deleting that image is refused (409), and the places listed include the page.
2. Student: complete page 1. Teacher: edit and publish page 1, then edit again and discard. The student's page 1 is still completed and the progress bars are unchanged.

### 11. Page delete and reorder stay immediate (Clarification Q1)
1. Teacher: reorder published pages. The student sees the new order at once.
2. Teacher: delete a page with unpublished changes. It disappears for the student immediately, both versions are gone, and no orphan rows are left in `lesson_page_published_blocks`.
