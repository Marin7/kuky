---

description: "Task list for spec 081 — Audio on Lesson Page Buttons and Flip Cards"
---

# Tasks: Audio on Lesson Page Buttons and Flip Cards

**Input**: Design documents from `/specs/081-lesson-page-audio/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Included, as for every earlier lesson-page feature. The plan calls for pure unit tests (`AudioTypeSnifferTest`, `BlockAudioTest`) and integration tests. Integration tests run in CI against Postgres; locally `./gradlew build` skips them.

**Organization**: Grouped by user story. Clip storage, upload, the public bytes endpoint and the block `audio_id` are needed by every story, so they live in the Foundational phase. That lets US1 be tested with clips uploaded through the API before the builder UI (US3) exists.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task).
- **[Story]**:
  - US1: the learner hears audio on buttons and flip cards.
  - US2: the per-page mute control.
  - US3: the teacher's audio library and attaching clips in the builder.
- Paths are relative to the repository root:
  - `BE` = `back-end/src/main/java/com/kuky/backend/lessons`
  - `BT` = `back-end/src/test/java/com/kuky/backend/lessons`
  - `FE` = `front-end/src`

---

## Phase 1: Setup

**Purpose**: The database schema. Nothing else compiles against audio until it exists.

- [X] T001 Create `back-end/src/main/resources/db/migration/V60__lesson_audio.sql`, following [data-model.md](data-model.md) §1–2:
  - Create `lesson_audio` with these columns:
    - `id UUID PK DEFAULT gen_random_uuid()`
    - `name VARCHAR(100) NOT NULL`
    - `file_name VARCHAR(255) NOT NULL`
    - `content_type VARCHAR(20) NOT NULL`, with `lesson_audio_type_check CHECK (content_type IN ('audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav'))`
    - `byte_size INT NOT NULL`, with `lesson_audio_size_check CHECK (byte_size BETWEEN 1 AND 10485760)`
    - `duration_ms INT NULL`
    - `data BYTEA NOT NULL`
    - `version INT NOT NULL DEFAULT 1`
    - `created_at`/`updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - Add the index `lesson_audio_created_idx (created_at DESC)`.
  - Add `audio_id UUID REFERENCES lesson_audio (id) ON DELETE RESTRICT` to both `lesson_page_blocks` and `lesson_page_published_blocks`, each with a partial index `WHERE audio_id IS NOT NULL`.
  - On the draft table only, add `lesson_page_blocks_audio_type_check CHECK (audio_id IS NULL OR type IN ('BUTTON','FLIP_CARD'))`.
  - Header comment: spec 081. Bytes are kept in the DB like `lesson_images`. `audio_id` is a column (not JSONB) so a clip in use by either version cannot be deleted. `version` is bumped on replace for immutable URLs.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: The clip library storage, upload, public bytes, block attachment (read and write) and front-end types that every story needs.

### Library storage and public bytes

- [X] T002 [P] Create `BE/service/AudioTypeSniffer.java`, a pure `final` class modelled on `ImageTypeSniffer`. `static Optional<String> detect(byte[])` returns the type for each signature in [research.md](research.md) R2:
  - `ID3` → `audio/mpeg`
  - an `0xFF` frame sync with layer bits ≠ 0 → `audio/mpeg`
  - ADTS with layer bits 00 → `audio/aac`
  - `ftyp` at offset 4 with brand in {`M4A `,`M4B `,`mp42`,`isom`,`iso2`,`mp41`,`dash`} → `audio/mp4`
  - `OggS` → `audio/ogg`
  - `RIFF`…`WAVE` → `audio/wav`

  Anything else, or `null`/short input, is empty.
- [X] T003 [P] Create `BT/AudioTypeSnifferTest.java`. Cover:
  - each accepted signature (build byte arrays inline)
  - JPEG (`FF D8 FF`), PNG, `RIFF…WEBP`, `<svg`, `<html`, an `ftyp` with an unknown brand, an empty array, `null` and a 2-byte array → all empty
- [X] T004 [P] Create the models `BE/model/LessonAudio.java` (record `id, name, fileName, contentType, byteSize, Integer durationMs, version, usageCount, createdAt, updatedAt`) and `BE/model/LessonAudioFile.java` (record `contentType, version, data`).
- [X] T005 [P] Create the exceptions `BE/exception/LessonAudioNotFoundException.java` (message "El audio no existe."), `BE/exception/LessonAudioInUseException.java` (built from a `List<String>` of usages, message "Este audio se usa en: a, b"), `BE/exception/InvalidLessonAudioException.java` (message passed in), and `BE/exception/InvalidLessonAudioNameException.java` (message "El nombre del audio debe tener entre 1 y 100 caracteres."). Map them in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java`, next to the image handlers: `LESSON_AUDIO_NOT_FOUND` 404, `LESSON_AUDIO_IN_USE` 409, `INVALID_LESSON_AUDIO` 422, and `InvalidLessonAudioNameException` → **400** `VALIDATION_ERROR` (the same status as the bean-validation failure on the rename body).
- [X] T006 Create `BE/repository/LessonAudioRepository.java`, mirroring `LessonImageRepository`. It must **never** `SELECT data` except in `findFile`.
  - `META_COLUMNS` includes `usage_count` as a count over `SELECT b.id FROM lesson_page_blocks b WHERE b.audio_id = a.id UNION SELECT pb.id FROM lesson_page_published_blocks pb WHERE pb.audio_id = a.id`.
  - Methods:
    - `insert(name, fileName, contentType, byteSize, durationMs, data)`
    - `findById`
    - `findFile`
    - `findPage(limit, offset)` (`ORDER BY created_at DESC, id`)
    - `count`
    - `replaceFile(id, fileName, contentType, byteSize, durationMs, data)` (version + 1, `updated_at = now()`)
    - `rename(id, name)`
    - `deleteById`
    - `findUsages(id, limit)` ("lesson › page" over pages whose draft or published blocks have `audio_id = :id`, each page once, ordered by lesson title then page `display_order`)
  - Depends on T004.
- [X] T007 Create `BE/dto/LessonAudioResponse.java` (fields as in [contracts/api.md](contracts/api.md) §1) and `BE/dto/LessonAudioPageResponse.java` (`items, page, pageSize, total`).
- [X] T008 Create `BE/service/LessonAudioService.java` (`@Service @Transactional`), modelled on `LessonImageService`:
  - `PAGE_SIZE = 24`; `MAX_BYTES = 10 * 1024 * 1024`.
  - `list(String rawPage)`: lenient clamp.
  - `upload(MultipartFile, String rawDurationMs)`.
  - `replaceFile(UUID, MultipartFile, String rawDurationMs)`.
  - `rename(UUID, String)`: strip control characters, then trim. If the result is empty or longer than 100 characters, throw `InvalidLessonAudioNameException` (→ 400 `VALIDATION_ERROR`), so an empty name, a too-long name and a name made only of control characters all get the same 400 as the bean-validation failure.
  - `delete(UUID)`: check usages → `LessonAudioInUseException`; catch `DataIntegrityViolationException` → same.
  - `getFile(UUID)`.
  - Validation: empty → "No se ha recibido ningún audio."; > 10 MB → "El audio supera el tamaño máximo de 10 MB."; sniff fails → "Formato no permitido. Usa MP3, M4A, OGG o WAV.".
  - The file name is sanitized with `LessonImageService.sanitizeName` (make it package-visible/static if needed). The default `name` is the file name without its last extension, cut to 100, or `"audio"`.
  - `durationMs` is parsed leniently: kept only if 1..3 600 000, else `null`.
  - Depends on T002, T005, T006, T007.
- [X] T009 Create `BE/controller/LessonAudioController.java` at `GET /api/v1/lesson-audio/{id}/content` (per [research.md](research.md) R4 and contracts §2):
  - Build the ETag `"{id}-{version}"`. If `If-None-Match` matches, return 304 with cache headers.
  - Otherwise return `ResponseEntity<Resource>` with a `ByteArrayResource`, `contentType` from the stored type, `Cache-Control` 365 days public immutable, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`, `Accept-Ranges: bytes`.
  - Spring's `Resource` handling then serves `Range` requests as 206.
  - Open it in `back-end/src/main/java/com/kuky/backend/config/SecurityConfig.java` with `.requestMatchers(HttpMethod.GET, "/api/v1/lesson-audio/*/content").permitAll()`, next to the image rule.
- [X] T010 Create `BE/controller/LessonAudioAdminController.java` at `/api/v1/admin/lesson-audio`. For now only `GET ?page=` (list) and `POST` multipart (`file`, optional `durationMs`) → 201. Rename, replace and delete come in US3. It is teacher-only through the existing `/api/v1/admin/**` matcher.

### Block attachment

- [X] T011 [P] Create `BE/service/BlockAudio.java`, a pure `final` class. `static UUID idOf(JsonNode content)` returns:
  - `null` when `audioId` is absent or JSON `null`
  - the UUID when `audioId` is a text node holding a valid UUID
  - otherwise it throws `IllegalArgumentException("El audio no es válido.")` (→ 422 `VALIDATION_ERROR`)

  Also add `static boolean accepts(String type)`, true for `BUTTON` and `FLIP_CARD`.
- [X] T012 [P] Create `BT/BlockAudioTest.java`. Cover:
  - absent → null
  - `null` → null
  - valid UUID → the UUID
  - number, object, `""` and `"not-a-uuid"` → `IllegalArgumentException`
  - `accepts` for BUTTON, FLIP_CARD, TEXT, IMAGE, ACTIVITY
- [X] T013 Update `BE/model/PageBlock.java`:
  - Add `UUID audioId, Integer audioVersion` as the last record components. Keep the existing secondary constructors compiling by passing `null, null`.
  - `viewContent()`: for BUTTON and FLIP_CARD with `audioId != null`, return a copy of the content (after `flipCardView()` for cards) with `audioId` (string) and `audioVersion` (default 1) added.
  - `publicContent()` already delegates to `viewContent()` for these types; keep it so.
  - Update the Javadoc.
- [X] T014 Update `BE/repository/PageBlockRepository.java`:
  - `selectBlock(set)` adds `a.version AS audio_version … LEFT JOIN lesson_audio a ON a.id = b.audio_id`.
  - `BLOCK_MAPPER` reads `audio_id`/`audio_version`.
  - `BLOCK_COLUMNS` gains `audio_id`, so `copyDraftToPublished`/`copyPublishedToDraft` copy it.
  - Add `setAudio(UUID blockId, UUID audioId)` (`UPDATE lesson_page_blocks SET audio_id = :a, updated_at = now() WHERE id = :id`).
  - Check every other place that builds a `PageBlock` (grep `new PageBlock(`) and pass the two new fields.
  - Depends on T013.
- [X] T015 Update `BE/service/PageBlockService.java`:
  - Inject `LessonAudioRepository`.
  - In `create` and `update`, after the type is known and before normalizing: `UUID audioId = BlockAudio.accepts(type) ? BlockAudio.idOf(content) : null;` then, if non-null, `audio.findById(audioId).orElseThrow(LessonAudioNotFoundException::new)`.
  - After the insert/update (inside the existing `lockForEdit` path, so the draft is marked changed), call `blocks.setAudio(id, audioId)` for BUTTON/FLIP_CARD, including `null` to remove.
  - Map a `DataIntegrityViolationException` from `setAudio` (clip deleted in between) to `LessonAudioNotFoundException`.
  - Make sure the flip-card update branch, which returns early, also stores the audio.
  - Depends on T008, T011, T014.
- [X] T016 [P] Update `FE/lib/pageBlocks.ts`: add `audioId?: string | null; audioVersion?: number` to `ButtonBlockContent` and `FlipCardContent` (with a comment pointing at spec 081). Make sure the default/empty contents used by the builder do not set them.
- [X] T017 [P] Create `FE/lib/lessonAudio.ts`, mirroring `FE/lib/lessonImages.ts` (contracts §4):
  - Types: `LessonAudio`, `LessonAudioPage`.
  - Constants: `LESSON_AUDIO_MAX_BYTES`, `LESSON_AUDIO_ACCEPT`.
  - `lessonAudioUrl(id, version)`.
  - `audioOf(content)` → `{ id, url } | null` (null unless `content.audioId` is a non-empty string).
  - `lessonAudioFileProblem(file)` (size; type only when `file.type` is non-empty and not `audio/*`).
  - `measureDurationMs(file)`: an object URL in `new Audio()`, resolving `Math.round(duration*1000)` on `loadedmetadata` if finite, else `null`. It also resolves `null` on `error` or a 5 s timeout, and always revokes the URL.
  - `formatDuration(ms)` (`m:ss`, "—" for null).
  - API calls: `listLessonAudio`, `uploadLessonAudio(file, durationMs)`, `replaceLessonAudioFile(id, file, durationMs)`, `renameLessonAudio(id, name)`, `deleteLessonAudio(id)`. Use multipart `FormData` with no `Content-Type` header, and `credentials: 'include'`.

**Checkpoint**: A clip can be uploaded over the API and attached to a button or card through the existing block endpoints. The public lesson JSON then carries `audioId`/`audioVersion`, and the content URL plays it.

---

## Phase 3: User Story 1 — Learner hears audio when clicking a button or turning a card (Priority: P1) 🎯 MVP

**Goal**: Clicking a button with audio toggles its clip: it plays from the start, or stops if that button's clip is playing. Every turn of a flip card plays its clip from the start. Existing behaviour is unchanged, one clip plays at a time, and leaving the page stops it. Speaker marks show which elements have audio and which one is playing.

**Independent Test**: Upload a clip with `POST /api/v1/admin/lesson-audio`, attach it to a button and a flip card with `PUT /api/v1/admin/lesson-page-blocks/{id}` (`content.audioId`), and publish. Then open `/lecciones/{id}` signed out and run [quickstart.md](quickstart.md) scenario 2.

### Tests for User Story 1

- [X] T018 [P] [US1] Create `BT/LessonAudioIntegrationTest.java` (style of `LessonImageIntegrationTest`), covering the foundational behaviour:
  - Uploading a tiny valid MP3 (an `ID3` header plus padding) returns 201 with the name derived from the file name and `durationMs` stored, and out-of-range duration → `null`.
  - Bad bytes → 422 `INVALID_LESSON_AUDIO`; over 10 MB → 422.
  - The list is newest first, with `pageSize` 24.
  - Anonymous `GET /api/v1/admin/lesson-audio` → 401/403.
  - Public content → 200 with the sniffed type, `Accept-Ranges: bytes` and the immutable cache header.
  - `Range: bytes=0-9` → 206 with `Content-Range: bytes 0-9/{size}` and a 10-byte body.
  - A matching `If-None-Match` → 304.
  - Unknown id → 404 `LESSON_AUDIO_NOT_FOUND`.
- [X] T019 [P] [US1] Extend `BT/FlipCardBlockIntegrationTest.java`, and add a test class `BT/BlockAudioIntegrationTest.java` if cleaner, for block audio:
  - Attaching to a BUTTON and to a FLIP_CARD returns `content.audioId`/`audioVersion`.
  - An update without `audioId` removes it.
  - Unknown id → 404 `LESSON_AUDIO_NOT_FOUND`; malformed → 422.
  - On a TEXT block, `audioId` is dropped and not stored.
  - After `publish`, the public `GET /api/v1/lessons/{id}` carries the audio; before publish it does not; `discard` restores the published `audio_id`.
  - A flip card with audio but an empty back stays out of the public lesson.

### Implementation for User Story 1

- [X] T020 [US1] Create `FE/components/lessons/PageAudioContext.tsx` (per [research.md](research.md) R7):
  - `PageAudioProvider` holds a lazily created single `HTMLAudioElement` in a ref (created on the first play only, never during SSR) and state `{ muted, playingKey, failedKey }`.
  - Actions:
    - `toggle(key, url)`: if muted, do nothing. If `playingKey === key`, pause and clear. Otherwise pause, set `src` (only if changed), `currentTime = 0`, call `play()` **synchronously**, and set `playingKey`. A rejected promise other than `AbortError` sets `failedKey`.
    - `play(key, url)`: same but always restarts.
    - `stop()`.
    - `setMuted(m)`: muting stops playback at once.
  - Event listeners: `ended` clears; `error` clears and sets `failedKey`. `failedKey` auto-clears after 2 s.
  - On unmount, pause, `removeAttribute('src')`, `load()`.
  - Export:
    - `useHasPageAudio()`
    - `usePageAudio()` (actions + `muted`)
    - `useBlockAudio(blockId, content)` → `{ hasAudio, playing, failed, toggle(), play() }`. Without a provider or without `audioOf(content)`, `hasAudio` is false and the actions are no-ops.
  - Depends on T017.
- [X] T021 [P] [US1] Create `FE/components/lessons/AudioMark.tsx`: a small decorative (`aria-hidden`) lucide `Volume2` icon.
  - Props `playing`, `failed`.
  - Playing: a gentle pulse (`animate-pulse` with `motion-reduce:animate-none`).
  - Failed: `VolumeX` for the 2 s window.
  - Sized to sit inside a button label or in a flip card corner.
- [X] T022 [US1] Update `FE/components/lessons/ButtonBlockView.tsx`:
  - New optional prop `blockId`. Use `useBlockAudio(blockId, content)`.
  - When `hasAudio`, render `AudioMark` after the label and append the localized `lessonView.audio.hasAudio` (", con audio") to the accessible name (visually hidden span).
  - The click handler calls `audio.toggle()` and then the existing `onClick` (if any). An inert button with audio is therefore clickable, while `disabled` still blocks both.
  - Pass `blockId` from every place that renders it: `FE/components/lessons/BlockRenderer.tsx` (`BlockView` BUTTON case and `LinkedButton`) and the builder preview call sites.
  - `ButtonBlockView` is the **only** place a button's audio is toggled. Its wrappers (`LinkedButton`, `LinkedItemButton`, `MatchingItem`) just pass `blockId` and must not call `useBlockAudio` themselves, so one click never toggles twice.
  - Depends on T020, T021.
- [X] T023 [US1] Update `FE/components/lessons/LinkedItemButton.tsx`: pass `blockId={block.id}` to its `ButtonBlockView`. Nothing else changes: the audio toggle, mark and accessible name come from T022. Dragging stays silent, because dnd-kit's 6 px activation distance keeps a drag from firing a click. Depends on T022.
- [X] T024 [US1] Update `FE/components/lessons/MatchingItem.tsx`: pass `blockId={item.id}` to the `ButtonBlockView` it renders for BUTTON items. TEXT/IMAGE items are unchanged. While the item is locked, `disabled` makes it silent too (spec edge case). Depends on T022.
- [X] T025 [US1] Update `FE/components/lessons/FlipCardBlockView.tsx`: use `useBlockAudio(id, content)`. In `turn()`, call `audio.play()` on **every** turn (both directions), before the flip state change. Show `AudioMark` in a corner of both faces (not over the label) and add the accessible-name suffix. Gating (`useReportActivityDone`) is untouched.
- [X] T026 [US1] Update `FE/routes/lecciones.$lessonId.tsx`: wrap the title line **and** the shown page (regular page or theory page) in `<PageAudioProvider key={shownPageId}>`. Every page change, revisit or reload remounts it, which stops audio and resets mute (FR-008, FR-013). Keep the existing `key={page.id}` subtree behaviour of `PageCompletionProvider` unchanged.
- [X] T027 [P] [US1] Add i18n keys to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: `lessonView.audio.hasAudio` (", con audio" / ", with audio" / ", cu audio") and `lessonView.audio.failed` ("No se pudo reproducir el audio" etc., used as the mark's `title`).

**Checkpoint**: [quickstart.md](quickstart.md) scenarios 2 and 4 (playback items) pass with clips attached over the API.

---

## Phase 4: User Story 2 — Learner mutes and unmutes the page's audio (Priority: P1)

**Goal**: On pages with visible audio, a speaker toggle left of the close X silences the page at once. Clicks keep their normal behaviour. The choice resets on every page and visit.

**Independent Test**: [quickstart.md](quickstart.md) scenario 3.

- [X] T028 [P] [US2] Create `FE/lib/pageAudio.ts`: a pure `pageHasAudio(blocks: PageBlock[]): boolean`. It is true when any top-level block, or any child of a `GROUP`, is a `BUTTON` or `FLIP_CARD` whose content has a non-empty `audioId`.
- [X] T029 [US2] Create `FE/components/lessons/AudioMuteToggle.tsx`:
  - Renders `null` outside a `PageAudioProvider`.
  - A `<button type="button" aria-pressed={muted}>` styled like the close X (same `h-9 w-9` ghost style), with lucide `Volume2` / `VolumeX`.
  - `aria-label`/`title` from `lessonView.audio.mute` ("Silenciar audio") / `lessonView.audio.unmute` ("Activar audio").
  - Click → `setMuted(!muted)`.
  - Depends on T020.
- [X] T030 [US2] Update `FE/routes/lecciones.$lessonId.tsx`: in the title line, move `ml-auto` from the close `Link` to a `flex shrink-0 items-center gap-1` wrapper holding `{hasAudio && <AudioMuteToggle />}` followed by the close X. `hasAudio = pageHasAudio(shownPage.blocks)` (theory: the single page). The toggle must sit inside the `PageAudioProvider` from T026. The title still wraps while the X and toggle stay on the line at phone width. Depends on T026, T028, T029.
- [X] T031 [P] [US2] Add i18n keys `lessonView.audio.mute` / `lessonView.audio.unmute` to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`.

**Checkpoint**: With US1, the visitor experience is complete. The mute control appears only on pages with visible audio, silences immediately, and resets on every page.

---

## Phase 5: User Story 3 — Teacher manages an audio library and attaches clips in the page builder (Priority: P1)

**Goal**: Upload, preview, rename, replace and delete clips (deletion is refused while a clip is in use). Attach, change or remove a clip in the button and flip card editors. Builder cards show the clips, and Vista previa plays the draft with the mute control.

**Independent Test**: [quickstart.md](quickstart.md) scenarios 1 and 4 (replace/remove/publish items).

### Tests for User Story 3

- [X] T032 [P] [US3] Extend `BT/LessonAudioIntegrationTest.java`:
  - Rename → 200 (a blank name → 400 `VALIDATION_ERROR`, over 100 → 400).
  - Replace the file → `version` + 1 with the name kept, and the public block content's `audioVersion` follows.
  - Delete an unused clip → 204.
  - Delete while used by a draft BUTTON → 409 `LESSON_AUDIO_IN_USE` naming "lesson › page".
  - Delete while used only by the **published** version (removed from the draft, not published) → 409.
  - After publishing the removal → 204.
  - `usageCount` counts a block in both versions once.

### Implementation for User Story 3

- [X] T033 [US3] Complete `BE/controller/LessonAudioAdminController.java`:
  - `PUT /{id}/file` (multipart `file`, optional `durationMs`).
  - `PUT /{id}` with `BE/dto/RenameLessonAudioRequest.java` (record `@NotBlank @Size(max = 100) String name`).
  - `DELETE /{id}` → 204.
  - All delegate to `LessonAudioService`.
- [X] T034 [P] [US3] Create `FE/components/admin/lessons/AudioLibraryDialog.tsx`, modelled on `ImageLibraryDialog.tsx` (Shadcn `Dialog`):
  - Props `open`, `onOpenChange`, `onChoose(audio: LessonAudio)`.
  - A paginated list (24/page, newest first) with name, duration (`formatDuration`), size (`formatBytes`) and usage count.
  - A per-row play/pause preview through its own local `PageAudioProvider` (one at a time).
  - Inline rename (Enter saves, Escape cancels).
  - **Reemplazar archivo** (hidden file input).
  - **Eliminar**, which shows the server's `LESSON_AUDIO_IN_USE` message on refusal.
  - **Elegir**.
  - **Subir audio**: runs `lessonAudioFileProblem` first, then `measureDurationMs`, then `uploadLessonAudio`; on success it prepends and highlights the new clip.
  - Accept attribute `LESSON_AUDIO_ACCEPT`, with a hint recommending MP3.
- [X] T035 [US3] Create `FE/components/admin/lessons/AudioAttachmentField.tsx`:
  - Props `audioId`, `audioVersion`, `onChange(next: { audioId: string | null; audioVersion?: number })`.
  - Empty: an **Añadir audio** button opens `AudioLibraryDialog`.
  - Set: shows the clip name and duration (fetched lazily from the dialog's choice, or the label "Audio" when only the id is known), a play/stop button (local provider), **Cambiar** and **Quitar**.
  - Depends on T034.
- [X] T036 [US3] Update `FE/components/admin/lessons/ButtonBlockEditor.tsx`: add `AudioAttachmentField` under the size picker, bound to `content.audioId`/`audioVersion`, so the existing save sends `audioId` inside `content`. Wrap the live preview in a `PageAudioProvider` and pass the block id, so the preview plays. Depends on T022, T035.
- [X] T037 [US3] Update `FE/components/admin/lessons/FlipCardBlockEditor.tsx`: the same `AudioAttachmentField`, with a provider around the clickable preview (every turn plays). The **Incompleta** logic is unchanged; audio never completes a card. Depends on T025, T035.
- [X] T038 [P] [US3] Update `FE/components/admin/lessons/FlipCardBlockCard.tsx` and the BUTTON card rendering in `FE/components/admin/lessons/PageContentEditor.tsx`: when the block has audio, show an `AudioMark` with a small listen/stop button (a builder-level `PageAudioProvider` around the block list in `PageContentEditor`, so only one clip plays at a time in the builder). Check that groups render their children's cards the same way (`GroupBlockCard.tsx`).
- [X] T039 [US3] Update `FE/routes/panel_.vista-previa.$pageId.tsx`: wrap the preview in `PageAudioProvider` and put `AudioMuteToggle` beside the page `<h1>` when `pageHasAudio(preview.blocks)`. Depends on T028, T029.
- [X] T040 [P] [US3] Add the admin i18n keys to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`:
  - `admin.audioLibrary.*`: title, upload, uploading, replace, rename, delete, choose, inUse fallback, tooLarge, badType, empty, play, stop, durationUnknown, mp3Hint
  - `admin.blockAudio.*`: add, change, remove, label

**Checkpoint**: The whole feature is usable end to end by Paula and learners.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T041 [P] Check that every error code in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java` (`LESSON_AUDIO_NOT_FOUND`, `LESSON_AUDIO_IN_USE`, `INVALID_LESSON_AUDIO`) and every endpoint matches `specs/081-lesson-page-audio/contracts/api.md`. `CLAUDE.md` refers to a top-level `contracts/api.md`, but none exists in the repository today, so this spec's contract is the reference. Fix whichever side drifted.
- [X] T042 [P] Update `CLAUDE.md`:
  - Add a **Lesson page audio** bullet to the back-end notes, covering:
    - the `lesson_audio` library (BYTEA ≤ 10 MB, `AudioTypeSniffer`, never `SELECT data` except `findFile`, browser-measured `duration_ms`)
    - `audio_id` FK RESTRICT on both block tables, in `BLOCK_COLUMNS`
    - `audioId` in BUTTON/FLIP_CARD content via `BlockAudio.idOf`, and `audioId`/`audioVersion` in `viewContent()`
    - the public Range-capable bytes endpoint
    - the single-element `PageAudioProvider` keyed per page (button toggles, card plays on every turn, per-page mute reset, `AudioMuteToggle` left of the X only when `pageHasAudio`)
    - audio never gates Continuar
  - Mention audio in the **Page buttons** and **Flip cards** bullets.
  - Mention audio and the mute toggle in the `/lecciones/{id}` and `/panel` rows of **Current pages**.
- [X] T043 Run `cd back-end && ./gradlew build` and `cd front-end && npm run build && npm run lint && npm run format`; fix any failures.
- [X] T044 Run every scenario in [quickstart.md](quickstart.md) in the browser: library, playback, toggle stop, single player, mute and per-page reset, activities/drag/matching, replace and draft/publish, keyboard/screen-reader names, reduced motion, load failure, and phone width. Take screenshots of the title line with the mute toggle and of a playing button/card as proof.
  - Measure SC-002 in DevTools (Network throttled to "Fast 4G", cache enabled): time from the click to the `playing` event, logged temporarily through the console or the Performance panel. Expected: under 1 s on the first play of a ~1 MB clip, and under 0.3 s when the same clip is replayed on that page (served from cache, `?v=` unchanged).
  - If the first play misses the target, set `preload="metadata"` on the shared player after the first user interaction. Do **not** preload clips on page load: FR-009 forbids autoplay, and preloading would waste mobile data.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001)** → **Foundational (T002–T017)** → user stories.
- **US1 (Phase 3)** depends only on Foundational (clips are attached over the API).
- **US2 (Phase 4)** depends on T020 (the provider) and T026 (the provider placement in the route), both from US1.
- **US3 (Phase 5)**: its back end (T032, T033) depends only on Foundational. Its builder UI (T036–T039) reuses the US1 views and provider (T020, T022, T025) and the US2 toggle (T029).
- **Polish (Phase 6)** comes after the stories being shipped.

### Within the Foundational phase

- T004 → T006 → T008 → T009/T010.
- T002 and T005 → T008. T007 → T008.
- T013 → T014 → T015. T008 and T011 → T015.
- T003, T012, T016 and T017 are independent of the back-end chain.

### Parallel opportunities

- **Foundational**: T002, T004, T005, T011, T016 and T017 can start together after T001. T003 and T012 are written alongside T002 and T011.
- **US1**: T018, T019, T021 and T027 are parallel. T022 follows T020; T023 and T024 follow T022; T025 and T026 follow T020.
- **US2**: T028 and T031 are parallel with T029. T030 comes last.
- **US3**: T032, T034, T038 and T040 are parallel. T035 → T036/T037.

## Parallel Example: User Story 1

```text
Task: "T018 [US1] LessonAudioIntegrationTest in BT/LessonAudioIntegrationTest.java"
Task: "T019 [US1] block audio integration tests in BT/FlipCardBlockIntegrationTest.java"
Task: "T021 [US1] AudioMark in FE/components/lessons/AudioMark.tsx"
Task: "T027 [US1] i18n keys in FE/i18n/locales/{es,en,ro}.ts"
```

## Parallel Example: User Story 3

```text
Task: "T032 [US3] rename/replace/delete-in-use tests in BT/LessonAudioIntegrationTest.java"
Task: "T034 [US3] AudioLibraryDialog in FE/components/admin/lessons/AudioLibraryDialog.tsx"
Task: "T038 [US3] audio marks on builder cards in FE/components/admin/lessons/FlipCardBlockCard.tsx"
Task: "T040 [US3] admin i18n keys in FE/i18n/locales/{es,en,ro}.ts"
```

## Implementation Strategy

### MVP first (User Story 1)

1. T001 (migration), then T002–T017 (foundation).
2. T018–T027: learners hear buttons and cards.
3. **Stop and validate**: upload and attach over the API, publish, and run quickstart scenario 2.

### Incremental delivery

1. Foundation + US1: playback works (clips authored over the API).
2. + US2: the mute control. Visitor-side complete.
3. + US3: Paula manages clips in the builder. This is the first increment worth shipping to her.
4. Polish: docs, full build, and browser verification (constitution workflow).

All three stories are P1 and will ship together. The split orders the work and keeps each increment testable.
