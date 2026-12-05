# Quickstart: validating Lesson Page Text Inputs

Prerequisites: local PostgreSQL + back-end (`local` profile), `npm run dev` in `front-end/`, an ADMIN account, a lesson with a page. See `CLAUDE.md`.

## 1. Unit tests (no DB)

```powershell
cd back-end; ./gradlew test --tests "*TextInputContentTest"
```

Expected: trimming, control-char removal, empty allowed, 100-char limit, extra keys dropped.

## 2. Teacher flow (`/panel/paginas/{pageId}`)

1. Click **Añadir cuadro de texto** → new block appears last as its own row, in edit mode, empty label, preview shows an empty single-line box. (US1-1)
2. Type a label → preview shows it above the box live. (US1-2)
3. Save, reload → label persisted. (US1-3)
4. Enter 101 characters → clear error, data unchanged. (US1-6)
5. Drag it beside another block / use move buttons; delete it with confirmation. (US1-4/5)
6. Fill the page to 30 blocks, add another → refused with the limit message. (US1-7)

## 3. Visitor flow (signed out, `/lecciones/{lessonId}?pagina=N`)

1. Page with text and two inputs (one unlabelled) → boxes at their positions, label shown when set. (US2-1)
2. Type in each → text appears independently; press Enter → nothing happens; paste multi-line text → one line; type past 2,000 → stops. (US2-2/4, FR-009)
3. Reload → boxes empty, no error. (US2-3)
4. Phone width, input in a 3-block row → fits, no horizontal scroll. (US2-5)
5. A page without inputs looks unchanged. (US2-6)
6. Network tab: typing triggers no requests. (FR-007)
7. Screen reader/inspect: labelled box named by its label; unlabelled one has an accessible name. (FR-012)

## 4. API / authorization (integration tests, CI)

Create/edit as ADMIN; 422 for a 101-char label; 409 at the 30-block limit; 401/403 for signed-out and STUDENT writes; public `GET /api/v1/lessons/{id}` includes the `TEXT_INPUT` block with `content.label`.
