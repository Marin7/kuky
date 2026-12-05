# Quickstart: validating Lesson Page Images

Prerequisites: local setup from `CLAUDE.md` (Postgres `kuky_dev`, back-end on :8081 with the `local` profile, `npm run dev` on :8080), signed in as the teacher, a lesson with at least two pages, and a few test images (a JPEG, a PNG, a GIF, a WebP, a > 5 MB file, and a text file renamed to `fake.jpg`).

## 1. Unit check (no database)

```powershell
cd back-end
./gradlew test --tests "*ImageTypeSnifferTest"
```

Expect: real JPEG/PNG/GIF/WebP headers accepted; renamed text file, SVG, truncated headers and empty input rejected.

## 2. Teacher authoring (browser)

1. **Panel → Lecciones → Páginas → Edit** on a page that has a text block → `/panel/paginas/{pageId}`.
2. **Añadir imagen** → upload the JPEG → block appears last, image visible; library now lists it with "0 → 1 usos".
3. Fill alt text and a caption → save → reload: both persist. Clear alt → saves (decorative).
4. Add a second image block via **Añadir imagen → pick existing** (same JPEG, no upload) → library shows 2 usos. Open another page and use it there too.
5. Reorder image/text blocks with the arrows; positions and pictures stay together.
6. In the library dialog, **Replace file** with the PNG → both pages show the PNG after reload.
7. Try to **delete** that image → refused, message names where it is used. Remove the blocks, then delete → succeeds.
8. Upload the > 5 MB file and `fake.jpg` → clear errors, library unchanged. Upload GIF and WebP → accepted.
9. Fill the page to 30 blocks → adding an image is refused with the limit message.

## 3. Visitor view (signed out / private window)

1. Open `/lecciones/{lessonId}?pagina=N` → text and images in order; a small image (e.g. 100 px) stays small and centered; a wide image shrinks to the text column.
2. Phone width (320 px): no horizontal scroll; caption shown under the image only when set.
3. Throttle the network: text readable before images arrive. Reload: image requests served from cache (`304`/memory cache), no re-download.
4. Replace an image's file as the teacher, reload as visitor → new picture (new `?v=`).
5. A page with no images looks identical to before.

## 4. Security checks

- Signed out / as a student: `POST /api/v1/admin/lesson-images`, `GET …/lesson-images`, `DELETE`, and image-block create all return 401/403.
- `GET /api/v1/lesson-images/{id}/content` works signed out; response headers include `nosniff` and the immutable cache policy.

## 5. Integration tests (CI)

`LessonImageIntegrationTest` runs against throwaway Postgres in CI (skipped locally).
