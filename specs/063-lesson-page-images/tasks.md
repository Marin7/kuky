---

description: "Task list for Lesson Page Images"
---

# Tasks: Lesson Page Images

**Input**: Design documents from `/specs/063-lesson-page-images/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres and skipped locally) plus a pure unit test for the image type sniffer, which runs locally. No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`). Builds on spec 062 (blocks already exist in `BE/lessons/` and `FE/components/admin/lessons/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = teacher adds/places/replaces/deletes images via the library (P1), US2 = visitors see the images (P1), US3 = alt description and caption (P2)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V40__lesson_images.sql` per [data-model.md](data-model.md): table `lesson_images` (id UUID PK default `gen_random_uuid()`, file_name VARCHAR(255) NOT NULL, content_type VARCHAR(20) NOT NULL with `CHECK` in the four allowed types, byte_size INT NOT NULL `CHECK (byte_size BETWEEN 1 AND 5242880)`, data BYTEA NOT NULL, version INT NOT NULL DEFAULT 1, created_at/updated_at TIMESTAMPTZ NOT NULL default `now()`) + index `lesson_images_created_idx (created_at DESC)`; alter `lesson_page_blocks`: add `image_id UUID NULL REFERENCES lesson_images(id) ON DELETE RESTRICT`, drop and re-add `lesson_page_blocks_type_check` as `CHECK (type IN ('TEXT','IMAGE'))`, add `CHECK ((type = 'IMAGE') = (image_id IS NOT NULL))`, add partial index `lesson_page_blocks_image_idx ON (image_id) WHERE image_id IS NOT NULL`

---

## Phase 2: Foundational (blocks all user stories)

**CRITICAL**: no user story work can begin until this phase is complete.

- [X] T002 [P] Create `BE/lessons/service/ImageTypeSniffer.java`: static `Optional<String> detect(byte[] data)` returning `image/jpeg` (`FF D8 FF`), `image/png` (`89 50 4E 47 0D 0A 1A 0A`), `image/gif` (`GIF87a`/`GIF89a`) or `image/webp` (`RIFF` + 4 bytes + `WEBP`), otherwise empty; null/short input → empty; no Spring dependencies (research R3)
- [X] T003 [P] Create pure unit test `back-end/src/test/java/com/kuky/backend/lessons/ImageTypeSnifferTest.java`: accepts real minimal headers for the four types; rejects a text file, SVG (`<svg`), truncated headers, empty and null input, and a file whose bytes are PNG regardless of any name
- [X] T004 [P] Create records in `BE/lessons/model/`: `LessonImage(UUID id, String fileName, String contentType, int byteSize, int version, int usageCount, Instant createdAt, Instant updatedAt)` (metadata only) and `LessonImageFile(String contentType, int version, byte[] data)`
- [X] T005 [P] Create exceptions in `BE/lessons/exception/`: `LessonImageNotFoundException` ("Imagen no encontrada."), `LessonImageInUseException` (message built from a list of "lección › página" strings, up to 5), `InvalidLessonImageException` (message supplied)
- [X] T006 Register handlers in `BE/config/GlobalExceptionHandler.java`: `LessonImageNotFoundException` → 404 `LESSON_IMAGE_NOT_FOUND`; `LessonImageInUseException` → 409 `LESSON_IMAGE_IN_USE`; `InvalidLessonImageException` → 422 `INVALID_LESSON_IMAGE`; also map `MaxUploadSizeExceededException` only if not already mapped (check first) to the same 422 code (depends on T005)
- [X] T007 [P] Create DTO records in `BE/lessons/dto/`: `LessonImageResponse(UUID id, String fileName, String contentType, int byteSize, int version, int usageCount, Instant createdAt, Instant updatedAt)` and `LessonImagePageResponse(List<LessonImageResponse> items, int page, int pageSize, long total)`
- [X] T008 Create `BE/lessons/repository/LessonImageRepository.java` (NamedParameterJdbcTemplate; **explicit column lists, never selecting `data` except in `findFile`**): `insert(fileName, contentType, byteSize, data)` → `LessonImage`, `findById(id)` with `usageCount`, `findFile(id)` → `Optional<LessonImageFile>`, `findPage(limit, offset)` newest first with `usageCount` via `LEFT JOIN`/subquery on `lesson_page_blocks.image_id`, `count()`, `replaceFile(id, fileName, contentType, byteSize, data)` (`version = version + 1`, `updated_at = now()`, returns updated row or empty), `deleteById(id)`, `findUsages(id, limit)` → list of "lesson title › page title" via `lesson_page_blocks → lesson_pages → lessons` (depends on T004)
- [X] T009 Extend `BE/lessons/model/PageBlock.java` with `UUID imageId` and `Integer imageVersion`; update `BE/lessons/repository/PageBlockRepository.java`: select `b.image_id` and `i.version AS image_version` via `LEFT JOIN lesson_images i ON i.id = b.image_id` in `findByPage`/`findByLesson`/`findById` (aliasing carefully; never join `data`), `insert(..., imageId)` accepting a nullable image id, new `setImage(id, imageId)`; keep TEXT behavior byte-for-byte identical (depends on T001)

**Checkpoint**: schema, sniffer, repositories ready.

---

## Phase 3: User Story 1 — Teacher adds and manages images via the library (Priority: P1)

**Goal**: The teacher uploads images to the library, adds image blocks (new upload or existing image), swaps a block's image, replaces a library file, removes blocks, and deletes unused images.

**Independent Test**: Follow quickstart §2 steps 1–2, 4–9: upload, add from library to two pages, replace the file, see delete refused while used then allowed, see invalid files and the 30-block limit refused.

- [X] T010 [US1] Create `BE/lessons/service/LessonImageService.java` (`@Service @Transactional`): `upload(MultipartFile)`, `replaceFile(id, MultipartFile)`, `list(page)` (24 per page, lenient clamping of `page`), `delete(id)`; shared private `validate(file)` → bytes: empty → `InvalidLessonImageException("No se ha recibido ninguna imagen.")`; > 5 MB (check `file.getSize()` **and** `bytes.length`) → message stating the 5 MB limit; `ImageTypeSniffer.detect` empty → "Formato no permitido. Usa JPG, PNG, WEBP o GIF."; stored `content_type` is the sniffed one, `file_name` sanitized (strip path, control chars, truncate to 255); `delete` throws `LessonImageInUseException` with `findUsages(id, 5)` when referenced (and also maps a `DataIntegrityViolationException` from the FK to the same exception for the race case), `LessonImageNotFoundException` when missing (depends on T002, T005, T008)
- [X] T011 [US1] Create `BE/lessons/controller/LessonImageAdminController.java` under `/api/v1/admin/lesson-images`: `GET ?page=N` (raw string param normalised leniently, returns `LessonImagePageResponse`), `POST` multipart `file` → 201, `PUT /{id}/file` multipart → 200, `DELETE /{id}` → 204; covered by the existing `/api/v1/admin/**` ADMIN rule (depends on T007, T010)
- [X] T012 [US1] Extend `BE/lessons/dto/CreatePageBlockRequest.java` and `UpdatePageBlockRequest.java` with an optional `UUID imageId`; in `BE/lessons/service/PageBlockService.java` add `IMAGE` handling: `create` for type `IMAGE` requires an existing `imageId` (else `LessonImageNotFoundException`; an FK failure on insert also maps to it), stores `content` as `{"alt":"","caption":""}` at this stage, counts toward the shared 30-block limit; `update` with an `imageId` on an `IMAGE` block swaps it via `setImage` under the page lock; `imageId` on a `TEXT` block or missing `imageId` on `IMAGE` create → `IllegalArgumentException` (422); `PageBlockAdminResponse` for IMAGE returns `content` as `{imageId, version, alt, caption}`; `delete`/`reorder`/`compact` must work unchanged for image blocks and must **not** touch `lesson_images`; update `PageBlockAdminController` only if signatures require (depends on T009, T010)
- [X] T013 [US1] Create integration test `back-end/src/test/java/com/kuky/backend/lessons/LessonImageIntegrationTest.java` (follow `PageBlockIntegrationTest`'s setup in the same package): teacher uploads PNG/JPEG/GIF/WebP → 201 and listed newest first; renamed text file, SVG, empty file and > 5 MB → 422 `INVALID_LESSON_IMAGE` with nothing stored; add image block by `imageId`, same image on a second page → `usageCount` 2; swap image keeps position; replace file → `version` 2 on both blocks; delete in-use → 409 naming usages, delete unused → 204; removing a block leaves the library image; image blocks share the 30-block limit; student and anonymous get 403/401 on every admin endpoint (depends on T011, T012)
- [X] T014 [P] [US1] Create `FE/lib/lessonImages.ts`: constants (`LESSON_IMAGE_MAX_BYTES = 5 * 1024 * 1024`, `LESSON_IMAGE_PAGE_SIZE = 24`, accepted MIME list), types `LessonImage`/`LessonImagePage`, `lessonImageUrl(id, version)` → `${API_ORIGIN}/api/v1/lesson-images/${id}/content?v=${version}`, and admin calls `listLessonImages(page)`, `uploadLessonImage(file)` and `replaceLessonImageFile(id, file)` (both `FormData`, **no JSON `Content-Type` header**, `credentials: "include"`), `deleteLessonImage(id)`; errors surfaced as the existing `ApiError` shape (look at `FE/lib/pageBlocks.ts` `apiCall`) (depends on T011 contract only)
- [X] T015 [US1] Extend `FE/lib/pageBlocks.ts`: `PageBlock` becomes a union `TextBlock | ImageBlock` (`type: "IMAGE"`, `content: { imageId: string; version: number; alt: string; caption: string }`); add `createImageBlock(pageId, imageId, alt, caption)` and `updateImageBlock(blockId, content, imageId?)`; keep existing text calls and type guards working (`isTextBlock`/`isImageBlock`) so current code compiles (depends on T014)
- [X] T016 [P] [US1] Create `FE/components/admin/lessons/ImageLibraryDialog.tsx` (Shadcn `Dialog`): paginated grid of library images (`loading="lazy"` previews via `lessonImageUrl`, file name, size, "usos" count, newest first, previous/next page controls), an **Upload** button (hidden `<input type="file" accept="image/jpeg,image/png,image/webp,image/gif">`, client-side pre-check of size ≤ 5 MB with the same message), per-image **Select**, **Replace file** and **Delete** (AlertDialog; shows the server's 409 message when in use), props `onSelect(image)` and `mode: "pick" | "swap"`; loading/empty/error states; every user-facing string through i18n (depends on T014)
- [X] T017 [US1] Update `FE/components/admin/lessons/PageContentEditor.tsx`: add an **Añadir imagen** button next to **Añadir texto** (disabled at `PAGE_BLOCK_MAX` and while another block is being edited) that opens `ImageLibraryDialog`; selecting (or uploading — upload auto-selects the new image) calls `createImageBlock` and refreshes the list; render IMAGE rows with a small preview, file info, move up/down (reusing the existing reorder), a **Change image** action (dialog in `swap` mode → `updateImageBlock(id, content, imageId)`) and delete (existing confirm); block numbering/limit/counting shared with text; surface server errors (409 limit, 404) via the existing `actionError` (depends on T015, T016)
- [X] T018 [P] [US1] Add Spanish, English and Romanian strings for the library dialog and image rows (`pageBlocks.addImage`, `lessonImages.*`: title, upload, replace, delete, deleteConfirm, inUse, uses, empty, loadError, tooLarge, badType, page n/N) in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`, next to the existing `pageBlocks` group

**Checkpoint**: teacher can manage the library and place image blocks (preview inside the builder works through the public bytes endpoint from US2 — implement T019–T020 before manual browser testing).

---

## Phase 4: User Story 2 — Visitors see the images (Priority: P1)

**Goal**: Anyone opens a lesson page and sees its images in order, natural size, centered, never wider than the text column; replaced images appear immediately; unchanged ones are cached.

**Independent Test**: Quickstart §3 and §4: signed-out view of a page with text/image/text, narrow-screen fit, cache behavior, replaced image shows new picture, page without images unchanged.

- [X] T019 [US2] Create `BE/lessons/controller/LessonImageController.java`: `GET /api/v1/lesson-images/{id}/content` (optional `v` param ignored) returning `byte[]` with `Content-Type` from the stored type, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`, `Cache-Control: public, max-age=31536000, immutable`, `ETag: "{id}-{version}"` and `304` on matching `If-None-Match`; unknown id → `LessonImageNotFoundException` (depends on T008, T005)
- [X] T020 [US2] Open the endpoint in `BE/config/SecurityConfig.java`: `.requestMatchers(HttpMethod.GET, "/api/v1/lesson-images/*/content").permitAll()` next to the other public lesson matchers, **before** the catch-all; confirm `/api/v1/admin/lesson-images/**` remains ADMIN-only (depends on T019)
- [X] T021 [US2] Update `BE/lessons/service/LessonPageService.java` public mapping: for `IMAGE` blocks build `content` as `{imageId, version, alt, caption}` from the block's stored `{alt,caption}` plus `imageId`/`imageVersion` (TEXT mapping untouched; pages without blocks still `[]`) (depends on T009)
- [X] T022 [US2] Extend `LessonImageIntegrationTest` (T013): public view JSON of `GET /api/v1/lessons/{id}` contains the IMAGE block with `imageId`/`version`/`alt`/`caption` in position among text blocks; `GET …/content` works anonymously with correct `Content-Type`, `nosniff`, immutable cache header and `304` on `If-None-Match`; after `replaceFile` the version in the view changes and the bytes are the new ones; page without image blocks serializes exactly as before (depends on T021, T020)
- [X] T023 [P] [US2] Create `FE/components/lessons/ImageBlockView.tsx`: `<figure className="my-6">` with `<img src={lessonImageUrl(...)} alt={alt} loading="lazy" decoding="async" className="mx-auto h-auto max-w-full">` (natural size, centered, never upscaled; empty `alt` renders `alt=""`), `<figcaption>` only when `caption` is non-empty (centered, muted, small), `onError` handler that hides the broken-image icon but keeps the alt text/layout (research R11); no `dangerouslySetInnerHTML` (depends on T014)
- [X] T024 [US2] Update `FE/components/lessons/BlockRenderer.tsx` to render `IMAGE` blocks with `ImageBlockView` (TEXT path unchanged; still returns `null` when there are no blocks) and widen `FE/lib/lessonPages.ts` types if they reference `PageBlock` narrowly (depends on T015, T023)
- [ ] T025 [US2] Verify in a running browser per [quickstart.md](quickstart.md) §3 (signed-out, 320 px and desktop widths, throttled network, replace-and-reload, page without images unchanged) and fix issues found (depends on T017, T024)

**Checkpoint**: US1 + US2 deliver the full usable feature (MVP).

---

## Phase 5: User Story 3 — Alt description and caption (Priority: P2)

**Goal**: Each image block has an optional alternative description and optional visible caption (≤ 200 chars each), editable without touching the picture.

**Independent Test**: Quickstart §2 step 3 and §3: caption visible under the image only when set, alt exposed to assistive technology, over-length refused, clearing alt saves.

- [X] T026 [US3] In `BE/lessons/service/PageBlockService.java` normalize and validate IMAGE `content`: read `alt` and `caption` as strings (missing → `""`), trim, strip control characters, each > 200 characters → `IllegalArgumentException` with a clear Spanish message (422); apply on create and update (update without `imageId` only changes alt/caption); replace the stub from T012 (depends on T012)
- [X] T027 [US3] Extend `LessonImageIntegrationTest`: create/update with alt and caption persists and is returned (admin and public views); 201-char alt or caption → 422 and nothing changes; empty alt accepted; editing alt/caption leaves `imageId`, `version` and position unchanged (depends on T026, T022)
- [X] T028 [P] [US3] Create `FE/components/admin/lessons/ImageBlockEditor.tsx`: preview of the current image, text inputs for **Descripción (alt)** and **Pie de foto**, live counters with the 200-character limit, helper text explaining that an empty description marks the image as decorative, **Save**/**Cancel**, and a **Change image** button that opens `ImageLibraryDialog` in `swap` mode; saves through `updateImageBlock`; uses the same dirty-state mechanism as `TextBlockEditor` (depends on T015, T016)
- [X] T029 [US3] Wire `ImageBlockEditor` into `FE/components/admin/lessons/PageContentEditor.tsx`: the image row's **Edit** opens it inline like the text editor; include its dirty state in the existing router blocker + `beforeunload` guard and the in-page "unsaved changes" confirmation (FR-015); new image blocks open the editor right after being added so alt/caption can be set (depends on T028, T017)
- [X] T030 [P] [US3] Add es/en/ro strings for alt/caption fields, counters, helper text and save/cancel in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts` (depends on T018 only for key placement)
- [ ] T031 [US3] Verify in a running browser: set/clear alt and caption, over-length blocked, caption absent when empty, unsaved-changes warning on image edits, screen-reader name via DOM inspection (`alt` attribute) (depends on T029, T024)

**Checkpoint**: all three stories complete.

---

## Phase 6: Polish & Cross-Cutting

- [X] T032 Update `CLAUDE.md` "Key implementation notes": add an **Lesson page images** bullet (library table `lesson_images` in Postgres `BYTEA`, `image_id` FK RESTRICT on blocks, sniffed types, public versioned immutable endpoint, admin library endpoints, alt/caption on the block) and mention `/panel/paginas/{pageId}` now offers image blocks in the Pages row of "Current pages"; update `specs/062-page-content-blocks` references only where they say images are future
- [X] T033 [P] Run `./gradlew build` in `back-end/` (unit tests + compilation; integration tests skip locally) and `npm run lint && npm run format && npm run build` in `front-end/`; fix any findings
- [ ] T034 Run the full [quickstart.md](quickstart.md) end to end in a running browser (teacher flow, visitor flow, security checks) and confirm SC-001…SC-007; record deviations in the PR description

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → stories → Polish.** T001 first; T009 depends on it.
- **US1 and US2 are both P1 and share the stack**: US1's back-end (T010–T013) and US2's endpoint/mapping (T019–T022) are independent of each other and can proceed in parallel after Phase 2; the front-end pieces T015–T017 and T023–T024 meet in `PageContentEditor`/`BlockRenderer`. Browser verification (T025) needs both.
- **US3** needs US1's block endpoints (T012) and editor (T017); it replaces T012's alt/caption stub.
- Within a story: repository → service → controller → front-end lib → components → wiring.

### Parallel opportunities

- Phase 2: T002, T003, T004, T005, T007 in parallel; then T006, T008, T009.
- US1: T014 and T018 parallel with back-end T010–T012; T016 parallel with T015 once T014 exists.
- US2: T023 parallel with T019–T021.
- US3: T028 and T030 parallel with T026.

```text
# Example: kick off Phase 2 together
T002 ImageTypeSniffer · T003 sniffer test · T004 models · T005 exceptions · T007 DTOs
```

## Implementation Strategy

1. **MVP = US1 + US2**: teacher can put images on pages and visitors see them (alt/caption empty). Ship-able after T025.
2. **Increment**: US3 adds accessibility text and captions.
3. Never select `lesson_images.data` outside `findFile`; any list/usage query must use explicit columns (research R2/R8).
4. Integration tests run in CI only; the unit test and both builds run locally.
