---

description: "Task list for spec 080 — Interactive Flip Cards on Lesson Pages"
---

# Tasks: Interactive Flip Cards on Lesson Pages

**Input**: Design documents from `/specs/080-interactive-reveal-items/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Included. The plan calls for them, matching every earlier block type: a pure normalizer unit test plus integration tests. Integration tests run in CI only; locally `./gradlew build` skips them.

**Organization**: Grouped by user story. The block type, storage and validation are shared by every story, so they live in the Foundational phase.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (learner turns cards, gating), US2 (teacher builds cards), US3 (signed-out and preview)
- Paths are relative to the repository root. `BE` = `back-end/src/main/java/com/kuky/backend/lessons`, `BT` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`.

---

## Phase 1: Setup

**Purpose**: Database schema for the new block type. Nothing else compiles against cards until this exists.

- [X] T001 Create `back-end/src/main/resources/db/migration/V59__flip_card_blocks.sql`:
  - Drop and re-add `lesson_page_blocks_type_check` with `'FLIP_CARD'` added to the V56 list. Leave `lesson_page_blocks_group_no_nesting_check` unchanged, because cards may sit in groups.
  - Add `front_image_id UUID REFERENCES lesson_images (id) ON DELETE RESTRICT` and `back_image_id UUID REFERENCES lesson_images (id) ON DELETE RESTRICT` to both `lesson_page_blocks` and `lesson_page_published_blocks`.
  - Add `lesson_page_blocks_card_images_check CHECK (type = 'FLIP_CARD' OR (front_image_id IS NULL AND back_image_id IS NULL))` on the draft table only.
  - Add four partial indexes `… (front_image_id) WHERE front_image_id IS NOT NULL` / `… (back_image_id) WHERE back_image_id IS NOT NULL`.
  - Header comment explaining spec 080 and why the ids are columns: FK protection, as in [research.md](research.md) R2.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Card storage, validation, read model and front-end types that every story needs.

**⚠️ CRITICAL**: No user-story work can begin until this phase is complete.

### Back-end model and repository

- [X] T002 [P] Extend the `PageBlock` record in `BE/model/PageBlock.java` with `UUID frontImageId, Integer frontImageVersion, UUID backImageId, Integer backImageVersion`, appended after `parentBlockId`.
  - Update `viewContent()`: for `FLIP_CARD`, return a copy of `content` in which `front` and `back` of kind `IMAGE` get `imageId` (string) and `version` (default 1) from those fields.
  - `publicContent()` keeps returning `viewContent()` for `FLIP_CARD`, since nothing is secret.
  - Update the record's Javadoc.
- [X] T003 Update `BE/repository/PageBlockRepository.java`:
  - `selectBlock(set)` adds `fi.version AS front_image_version, bi.version AS back_image_version` with `LEFT JOIN lesson_images fi ON fi.id = b.front_image_id LEFT JOIN lesson_images bi ON bi.id = b.back_image_id`.
  - The row mapper reads the four new values.
  - `BLOCK_COLUMNS` gains `front_image_id, back_image_id`, so publish and discard copy them.
  - Add `setCardImages(UUID id, UUID frontImageId, UUID backImageId)`, which also sets `updated_at = now()`.
  - Fix every other `new PageBlock(…)` call site the compiler reports (search `new PageBlock(` under `back-end/src`).
- [X] T004 [P] Update `findUsages` in `BE/repository/LessonImageRepository.java`. In both `lesson_page_blocks` and `lesson_page_published_blocks`, the sub-select must match `image_id = :id OR front_image_id = :id OR back_image_id = :id`. Update the Javadoc.

### Back-end validation and service

- [X] T005 [P] Create the pure helper `BE/service/FlipCardContent.java`, modelled on `ButtonContent`/`TextInputContent`:
  - Constants: `ICONS = List.of("info","lightbulb","question","book","star","eye","message","search","sparkles","puzzle")`, `DEFAULT_ICON = "lightbulb"`, `LABEL_MAX = 60`, `TEXT_MAX = 120`, `ALT_MAX = 200`.
  - `record Normalized(JsonNode content, UUID frontImageId, UUID backImageId)`.
  - `static Normalized normalize(JsonNode content, boolean allowEmptyText)`:
    - Plain text is trimmed and stripped of control characters.
    - `front.kind` ∈ `ICON|IMAGE`. ICON → `{kind, icon, label}`, with the icon required to be in `ICONS`. IMAGE → `{kind, alt, label}` plus a required UUID `imageId`.
    - `back.kind` ∈ `TEXT|IMAGE`. TEXT → `{kind, text}`, 1–120 characters, or 0 when `allowEmptyText`. IMAGE → `{kind, alt}` plus a required `imageId`.
    - `color` ∈ `ButtonContent.COLORS` and `size` ∈ `ButtonContent.SIZES`, defaulting to `primary` / `MEDIUM` when missing.
    - Fields that don't belong to the chosen kind are dropped. Image ids are returned in `Normalized` and **not** kept in `content`.
    - Every violation throws `IllegalArgumentException` with a Spanish message (→ 422).
  - `static boolean isComplete(PageBlock b)`: the back is non-empty TEXT or IMAGE with `backImageId`, and the front is ICON or has `frontImageId`.
- [X] T006 [P] Create `BT/FlipCardContentTest.java`. Cover:
  - valid icon/text and image/image cards;
  - defaults for colour/size;
  - unknown kind, icon, colour or size → exception;
  - label 61, text 121 and alt 201 characters → exception;
  - empty text allowed only with `allowEmptyText`;
  - an IMAGE side without `imageId` → exception;
  - an ICON/TEXT side that sent `imageId` → the returned id is null;
  - stray fields dropped;
  - control characters stripped;
  - `isComplete` true and false cases.
- [X] T007 Wire `FLIP_CARD` into `BE/service/PageBlockService.java`:
  - Add `TYPE_FLIP_CARD`.
  - In `create`: reject a top-level `imageId` for this type (extend the existing "Solo los bloques de imagen llevan una imagen." branch). Call `FlipCardContent.normalize(content, true)` and verify each returned image id with `images.findById(...).orElseThrow(LessonImageNotFoundException::new)`. Insert with the normalized content, then call `blocks.setCardImages`, all inside the existing try/catch that maps `DataIntegrityViolationException` → `LessonImageNotFoundException`.
  - In `update`: reject a top-level `imageId`, call `normalize(content, false)`, verify the images, then call `updateContent` and `setCardImages`.
  - `normalizeContent` must route `FLIP_CARD` to the card path and not fall through to `RichTextDocument`.
  - Cards are leaf blocks, so they are allowed with `parentId`, which needs no `isContainer` change.
- [X] T008 [P] Update `BE/service/TheoryBlocks.java` so `isAllowed` accepts `FLIP_CARD` at top level and inside a `GROUP`. Update the refusal message in `PageBlockService.create` to "Las lecciones de teoría solo admiten texto, imágenes, tarjetas interactivas y grupos." Add the matching cases to `BT/TheoryBlocksTest.java`.
- [X] T009 Update `BE/service/PublicPageAssembler.java` to drop `FLIP_CARD` blocks for which `FlipCardContent.isComplete` is false. Apply it at top level and inside group `children`, in both the published view and the admin preview (`blocksByPage(…, true)`).

### Front-end types and API

- [X] T010 [P] In `FE/lib/pageBlocks.ts`:
  - Add the types `FlipCardFront` (`{kind:"ICON"; icon: FlipCardIcon; label: string}` | `{kind:"IMAGE"; imageId: string; version?: number; alt: string; label: string}`), `FlipCardBack` (`{kind:"TEXT"; text: string}` | `{kind:"IMAGE"; imageId: string; version?: number; alt: string}`), `FlipCardContent` (`{front, back, color: ButtonColor, size: ButtonSize}`) and `FlipCardBlock` (`type: "FLIP_CARD"`, `row?`).
  - Add `FlipCardBlock` to the `PageBlock` union and to the group child type, if one exists.
  - Add the constants `FLIP_CARD_ICONS` (same order as Java), `FLIP_CARD_LABEL_MAX_LENGTH = 60`, `FLIP_CARD_TEXT_MAX_LENGTH = 120`, `FLIP_CARD_ALT_MAX_LENGTH = 200`, `DEFAULT_FLIP_CARD`, and an `isFlipCardComplete(content)` helper.
  - Add `createFlipCardBlock(pageId, parentId?)`, which posts `DEFAULT_FLIP_CARD` like `createButtonBlock`.
  - Add "keep identical to `FlipCardContent.java`" comments.
- [X] T011 [P] Create `FE/components/lessons/FlipCardIcon.tsx`, which maps each `FLIP_CARD_ICONS` id to a `lucide-react` icon (Info, Lightbulb, CircleHelp, BookOpen, Star, Eye, MessageCircle, Search, Sparkles, Puzzle). Unknown ids fall back to Lightbulb, and the icon is `aria-hidden`.

**Checkpoint**: Cards can be created, updated, published and read over the API. Back-end compiles and unit tests pass (`./gradlew build`).

---

## Phase 3: User Story 1 — Learner discovers theory by turning cards (Priority: P1) 🎯 MVP

**Goal**: Published cards render on `/lecciones/{id}`, flip in place on click/Enter/Space, and gate **Continuar** until each one has been turned once on this visit.

**Independent Test**: Create two cards on a published page with the API (or the builder once US2 exists) and publish. As a signed-in learner, Continuar is disabled with the cards reason. Turn one card: still disabled. Turn it back and turn the other: enabled. Press Continuar: the page is completed. Revisit: the cards are unturned and gated again.

### Tests for User Story 1

- [X] T012 [P] [US1] Create `BT/FlipCardBlockIntegrationTest.java`, following `ButtonBlockIntegrationTest` / `GroupBlockIntegrationTest`. Cover:
  - create (empty text allowed) → 201;
  - update with an empty back → 422; a top-level `imageId` → 422; an unknown image → 404;
  - an image/image card round-trips `imageId` + `version` in admin content;
  - create inside a group;
  - create on a theory lesson;
  - after publish, the public `GET /api/v1/lessons/{id}` contains the complete card (also inside a group) with full content and omits a never-edited incomplete card.
- [X] T013 [P] [US1] Add a FLIP_CARD case to `BT/PageBlockPublicContentTest.java`: `publicContent()` equals `viewContent()` and includes front/back image `imageId` + `version`.

### Implementation for User Story 1

- [X] T014 [US1] Create `FE/components/lessons/FlipCardBlockView.tsx`:
  - **Props**: `block` (or `content` + `id`), `reportDone?: boolean`.
  - **Control**: a single `<button type="button" aria-pressed={showingBack}>` toggling local `showingBack`. On the first turn, set `turnedOnce` and call `useReportActivityDone(id, turnedOnce)` from `PageCompletionContext`.
  - **Size**: a square of 9/13/17 rem for SMALL/MEDIUM/LARGE, plus `max-w-full`, centred in its cell.
  - **Flip**: two absolutely stacked faces with Tailwind 4 3D utilities (`perspective-[…]`, `transform-3d`, `backface-hidden`, `rotate-y-180`) and `transition-transform duration-400 motion-reduce:transition-none` (≤ 400 ms, so SC-003's < 0.5 s holds).
  - **Front**: `FlipCardIcon` or `<img src={lessonImageUrl(id, version)} alt={alt} class="object-contain">`, with the optional label below.
  - **Back**: wrapped centred plain text (font scaled by size) or the picture, `object-contain`.
  - **Colours**: from the same palette as `ButtonBlockView`. Reuse or export its `COLOR_CLASSES` rather than duplicating them. Unknown colour/size fall back to defaults.
  - **Accessibility**: the hidden face gets `aria-hidden` + `inert`. `aria-label` = label → front alt → `t("lessonView.flipCard.name")`; a visually hidden live region announces the back text or back alt when it is turned.
- [X] T015 [US1] Render `FLIP_CARD` in `FE/components/lessons/BlockRenderer.tsx` (the `BlockView` dispatch, including group children) with `FlipCardBlockView`. Add `FLIP_CARD` to any exhaustive type switch there and in `FE/components/lessons/GroupBlockView.tsx` if it filters child types.
- [X] T016 [US1] Update `FE/lib/pageProgress.ts` so `requiredActivityIds(blocks)` returns the top-level activity ids plus the ids of `FLIP_CARD` blocks at top level **and** in each `GROUP`'s `children`. Update the header comment: cards may sit in groups, activities never do. Export `requiredFlipCardIds(blocks)` for the reason message.
- [X] T017 [US1] In `FE/routes/lecciones.$lessonId.tsx` `PageContinueBar`, pick the blocked reason from what is still missing, using `requiredFlipCardIds` and the activity ids:
  - only cards left → `t("lessonView.continueBlockedCards")`;
  - only activities left → `t("lessonView.continueBlocked")` (unchanged);
  - both left → `t("lessonView.continueBlockedBoth")`.
- [X] T018 [P] [US1] Add i18n keys to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`:
  - `lessonView.continueBlockedCards` (es "Gira todas las tarjetas para continuar.", en "Turn all the cards to continue.", ro "Întoarce toate cartonașele pentru a continua.");
  - `lessonView.continueBlockedBoth` (es "Completa las actividades y gira todas las tarjetas para continuar.", en "Complete the activities and turn all the cards to continue.", ro "Completează activitățile și întoarce toate cartonașele pentru a continua.");
  - `lessonView.flipCard.name` ("Tarjeta interactiva" / "Interactive card" / "Cartonaș interactiv");
  - `lessonView.flipCard.showingBack` (announcement prefix).

**Checkpoint**: The MVP. Learners see, turn and are gated by cards; theory lessons work through the API-created cards.

---

## Phase 4: User Story 2 — Teacher adds and edits cards in the page builder (Priority: P1)

**Goal**: **Añadir tarjeta interactiva** in the builder (regular and theory pages, top level and inside groups), a full editor with a live flipping preview, an incomplete marker, arrangement like other blocks, and picture protection messaging.

**Independent Test**: [quickstart.md](quickstart.md) scenarios 1–5 and 7.

### Tests for User Story 2

- [X] T019 [P] [US2] In `BT/LessonImageIntegrationTest.java`, add: deleting a picture used as a card's front (draft only) → 409 `LESSON_IMAGE_IN_USE` naming "lesson › page"; the same for a back picture used only in the published version; replacing the file bumps the `version` seen in card content; deleting the card leaves the picture deletable.
- [X] T020 [P] [US2] In `BT/PageDraftPublishIntegrationTest.java`, add: publish copies a card's `front_image_id`/`back_image_id`; discard restores them after the draft switched the back to text; a draft edit of a card leaves the public version unchanged until publish.

### Implementation for User Story 2

- [X] T021 [P] [US2] Extract the colour swatches and size selector from `FE/components/admin/lessons/ButtonBlockEditor.tsx` into a named component, `FE/components/admin/lessons/ColorSizePicker.tsx` (props `color`, `size`, `onChange`). Use it in `ButtonBlockEditor` with no visible change.
- [X] T022 [US2] Create `FE/components/admin/lessons/FlipCardBlockEditor.tsx`, following the structure, save/cancel flow and error display of `ButtonBlockEditor`/`ImageBlockEditor`.
  - **Front section**: an `Icono` / `Imagen` toggle. Icono shows a grid of `FLIP_CARD_ICONS` rendered with `FlipCardIcon`. Imagen shows a **Elegir imagen** button opening the existing `ImageLibraryDialog`, a thumbnail, and an alt field with a counter of 200. Both kinds have a label field with a counter of 60.
  - **Back section**: a `Texto` / `Imagen` toggle. Texto is a single textarea with a counter of 120, plain text. Imagen uses the picker + alt as above.
  - `ColorSizePicker`.
  - **Live preview**: `FlipCardBlockView` without a completion provider.
  - **Save**: calls the existing `updatePageBlock(id, content)` and shows server 422 messages. The client disables Save while the back is empty or a picture side has no picture.
- [X] T023 [P] [US2] Create `FE/components/admin/lessons/FlipCardBlockCard.tsx`, the builder list item:
  - It shows a small front preview (icon or thumbnail + label) and a back summary (the text, or "Imagen").
  - It shows an **Incompleta** badge when `!isFlipCardComplete(content)`.
  - It receives the same props and slots `PageContentEditor.tsx` passes when it renders a BUTTON item (around the `block.type === "BUTTON"` branch, ~line 798): drag handle, move buttons, Edit and Delete. It renders them the same way, so cards look and move like buttons.
- [X] T024 [US2] In `FE/components/admin/lessons/PageContentEditor.tsx`:
  - Add an **Añadir tarjeta interactiva** button that calls `createFlipCardBlock` and opens `FlipCardBlockEditor`. Show it on theory pages too: extend the theory whitelist of visible add buttons to TEXT/IMAGE/GROUP/FLIP_CARD.
  - Dispatch `FLIP_CARD` blocks to `FlipCardBlockCard` / `FlipCardBlockEditor` next to the existing BUTTON branch (~line 798).
  - Treat cards as ordinary leaf blocks for drag-and-drop and move buttons: do not add them to `noGroup`.
  - Make sure linked-block pickers (`LinkedBlocksPicker`, matching/activity candidates) do **not** offer cards.
- [X] T025 [US2] In `FE/components/admin/lessons/GroupBlockCard.tsx`, add the per-group "add card" button, created with `parentId`, and render child cards with `FlipCardBlockCard`.
- [X] T026 [P] [US2] Add the builder i18n keys to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: add button, editor section titles (Anverso / Reverso), kind toggles, icon names (for tooltips/aria), label/text/alt labels and counters, the Incompleta badge, and empty-back/missing-picture validation messages.

**Checkpoint**: The teacher can build, arrange, publish and preview cards entirely from the UI; US1 behaviour is visible end to end.

---

## Phase 5: User Story 3 — Signed-out visitors and previews (Priority: P3)

**Goal**: Cards flip for signed-out visitors without gating navigation, and they flip in **Vista previa** without recording anything.

**Independent Test**: [quickstart.md](quickstart.md) scenarios 5 (preview part) and 9.

- [X] T027 [US3] Verify in `FE/routes/lecciones.$lessonId.tsx` that the signed-out path (no `ContinueBar`) renders `FlipCardBlockView` through the same `BlockRenderer` and that previous/next stay enabled. Fix any place where card gating leaks into signed-out navigation.
- [X] T028 [US3] Verify `FE/routes/panel_.vista-previa.$pageId.tsx` (the draft preview with `BlockRenderer localChecks`) renders cards that flip, with no `PageCompletionProvider`, so `useReportActivityDone` is a no-op and nothing is recorded. Adjust it if the preview mounts a provider that would gate or record.

**Checkpoint**: All three stories work independently.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T029 [P] Update `CLAUDE.md`:
  - Add a **Flip cards** bullet to the back-end notes: the `FLIP_CARD` block, the V59 columns `front_image_id`/`back_image_id` with FK RESTRICT on both tables, `FlipCardContent` limits mirrored in `lib/pageBlocks.ts`, incomplete cards hidden publicly, theory allowed, not secret, and the client-only turned state gating Continuar through `requiredActivityIds` (including group children).
  - Mention cards in the **Lesson page images** bullet (in-use also via cards) and the **Theory lessons** bullet (whitelist).
  - Mention cards in the `/lecciones/{id}` and `/panel` rows of **Current pages**.
- [X] T030 Run `cd back-end && ./gradlew build` and `cd front-end && npm run build && npm run lint && npm run format`; fix any failures.
- [X] T031 Run every scenario in [quickstart.md](quickstart.md) in the browser: builder, picture protection, arrangement at phone width, publish/preview, gating, theory, incomplete card, signed out, keyboard/reduced motion, and the no-regression page. Take screenshots of a flipped card row and the gated Continuar bar as proof.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001)** → **Foundational (T002–T011)** → user stories.
- **US1 (Phase 3)** depends only on Foundational. It can be tested with cards created through the API.
- **US2 (Phase 4)** depends on Foundational. T022/T023 use `FlipCardBlockView` from T014 for the preview, so do T014 first or alongside.
- **US3 (Phase 5)** depends on US1 (T014–T016).
- **Polish (Phase 6)** comes after the stories you are shipping.

### Within the Foundational phase

- T002 → T003 (the repository builds the record), and T003 → T007/T009.
- T005 → T006, T007, T009.
- T004, T008, T010 and T011 are independent of each other.

### Parallel opportunities

- **Foundational**: T002, T004, T005, T008, T010 and T011 touch different files and can start together after T001. T006 can be written next to T005.
- **US1**: T012, T013 and T018 run in parallel with T014. T015, T016 and T017 follow T014 (same view and route).
- **US2**: T019, T020, T021, T023 and T026 are parallel. T022 needs T021. T024 needs T022 and T023. T025 needs T023.

## Parallel Example: User Story 1

```text
Task: "T012 [US1] FlipCardBlockIntegrationTest in BT/FlipCardBlockIntegrationTest.java"
Task: "T013 [US1] FLIP_CARD case in BT/PageBlockPublicContentTest.java"
Task: "T014 [US1] FlipCardBlockView in FE/components/lessons/FlipCardBlockView.tsx"
Task: "T018 [US1] i18n keys in FE/i18n/locales/{es,en,ro}.ts"
```

## Parallel Example: User Story 2

```text
Task: "T019 [US2] image-in-use via cards in BT/LessonImageIntegrationTest.java"
Task: "T020 [US2] publish/discard card images in BT/PageDraftPublishIntegrationTest.java"
Task: "T021 [US2] ColorSizePicker extraction in FE/components/admin/lessons/ColorSizePicker.tsx"
Task: "T023 [US2] FlipCardBlockCard in FE/components/admin/lessons/FlipCardBlockCard.tsx"
```

## Implementation Strategy

### MVP first (User Story 1)

1. T001 (migration), then T002–T011 (foundation).
2. T012–T018: learners see and turn cards, and Continuar is gated.
3. **Stop and validate**: create cards over the API, publish, and run quickstart scenario 6.

### Incremental delivery

1. Foundation + US1: cards visible and gating (API-authored).
2. + US2: the teacher authors cards in the builder. This is the first increment that is useful to ship to Paula.
3. + US3: confirm the signed-out and preview paths.
4. Polish: docs, full build, browser verification (constitution workflow).

In practice US1 and US2 ship together, since the teacher needs the builder. The split mainly orders the work and keeps each piece testable.
