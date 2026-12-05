# Quickstart: validating Page Content Blocks

Prerequisites: local setup from `CLAUDE.md` (Postgres `kuky_dev`, back-end on :8081 with the `local` profile, `npm run dev` on :8080), signed in as the teacher account, and a lesson with at least two pages (create them in **Panel → Lecciones → Páginas**).

## 1. Unit check (no database)

```powershell
cd back-end
./gradlew test --tests "*RichTextDocumentTest"
```

Expect: scripts/unknown nodes unwrapped, `javascript:`/`data:`/`//evil.com` links stripped to plain text, heading level 1 and 4 mapped to the two permitted levels, empty/whitespace-only document rejected, > 10,000 visible characters rejected.

## 2. Teacher authoring (browser)

1. **Panel → Lecciones → Páginas**, choose **Edit content** on a page → opens `/panel/paginas/{pageId}` with an empty state.
2. Add a text block: a section heading, a bold word, an italic word, a bullet list, a numbered list, an external link (`https://example.com`) and an internal link (`/cursos`). **Save**.
3. Add a second block, then **move it up**; confirm the first block can't move up and the last can't move down. Delete a third block (confirm dialog) and confirm order closes up.
4. Type in a block and try to leave without saving → warned (FR-020).
5. Try saving an empty block and a block over 10,000 characters → clear error, nothing changed.
6. Add blocks until 30 exist → the next add is refused with a clear message.

## 3. Visitor view (signed out / private window)

1. Open the lesson at `/lecciones/{lessonId}?pagina=N` → title and description, then the blocks in the saved order with headings, emphasis, lists and links rendered.
2. External link opens in a new tab; the internal link navigates in the same tab.
3. Move between pages with next/previous → each page shows only its own blocks, with no loading delay.
4. A page with no blocks looks exactly as before (no gap or placeholder).
5. Check a phone-width viewport: no horizontal scroll, even with a very long unbroken word or URL.

## 4. Safety checks

```powershell
# as the teacher (cookie jar from a login), submit hostile content directly to the API
# expect 201 and a response whose stored content has the script/handler/javascript: link removed
```

Verify with `GET /api/v1/lessons/{lessonId}` (no auth) that the stored document contains only whitelisted nodes/marks and that the `javascript:` link survives only as plain text. Verify a student session and a signed-out request to every admin endpoint in `contracts/api.md` get 403/401.

## 5. Cascade and regression

- Delete a page that has blocks → its blocks are gone (`SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = '<id>'` → 0).
- Move a lesson to another unit → its pages keep their blocks.
- Open a lesson created before this feature → unchanged "no content yet" / page-only view.

## 6. Integration tests (CI)

`PageBlockIntegrationTest` covers: create/append, 30-block limit, update, delete + compaction, reorder (valid and mismatched ids), cascade on page delete, 401/403 for non-teachers, public view includes `blocks`. Skipped locally per `CLAUDE.md`; runs in CI against Postgres.
