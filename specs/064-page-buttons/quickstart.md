# Quickstart: validating Lesson Page Buttons

Prerequisites: local PostgreSQL + `back-end` running with the `local` profile, `npm run dev` in `front-end/`, a teacher (ADMIN) account, an existing lesson with a page. See `CLAUDE.md` for setup commands.

## 1. Unit tests (no DB)

```powershell
cd back-end; ./gradlew test --tests "*ButtonContentTest"
```

Expected: label trimming/length, palette and size whitelist, extra keys dropped.

## 2. Teacher flow (browser, `/panel/paginas/{pageId}`)

1. Click **Añadir botón** → a new block "Botón" appears last, in edit mode, preview shows medium primary button. (US1-1)
2. Change label, pick each color swatch and each size → preview updates live. (US1-2, FR-006)
3. Save, reload the builder → same label/color/size. (US1-3)
4. Clear the label (or paste 41 characters) and save → clear error, data unchanged. (US1-6)
5. Move the button up/down among text/image blocks, then delete it (confirm dialog). (US1-4/5)
6. Fill the page to 30 blocks, try **Añadir botón** → refused with the limit message. (US1-7)

## 3. Visitor flow (signed out, `/lecciones/{lessonId}?pagina=N`)

1. Page with text, a small blue button, a large red button, more text → order, colors, label, visibly different sizes. (US2-1/2)
2. Click and press Enter/Space on each button → nothing happens, no navigation, no console error. (US2-3, SC-006)
3. Phone-sized viewport with a 40-character label → wraps, no horizontal scroll. (US2-4)
4. A page without buttons looks exactly as before. (US2-5)
5. Edit a button as the teacher, reload the public page → new look. (US2-6)

## 4. API / authorization (integration tests, CI)

`ButtonBlockIntegrationTest`: create/update/validation (`422`), limit (`409`), reorder with mixed types, delete, public JSON shape, and `401/403` for signed-out/student callers on the admin endpoints.
