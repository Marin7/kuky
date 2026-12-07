# Research: Interactive Flip Cards on Lesson Pages

All spec clarifications were resolved in `/speckit-clarify`; no `NEEDS CLARIFICATION` remained in the Technical Context. The items below record the design decisions taken while mapping the spec onto the existing page-block code.

## R1 — One new block type `FLIP_CARD` in `lesson_page_blocks`

- **Decision**: Add the block type `FLIP_CARD` to the existing ordered, row-arranged block stack (widen `lesson_page_blocks_type_check`). It is a childless leaf block like `BUTTON`/`TEXT_INPUT`: allowed at top level **and inside groups**, never a container, never linked by activities.
- **Rationale**: Every earlier block kind (TEXT, IMAGE, BUTTON, TEXT_INPUT, activities) is a row of the same table with a typed JSONB `content`. Reusing it gives arrangement, groups, the 100-block limit, draft/publish copy, preview and delete for free.
- **Alternatives considered**: A separate `flip_cards` table (rejected: duplicates ordering/locking/publish logic); turning `BUTTON` into a card with a "reveal" option (rejected: buttons are activity answers; mixing roles would complicate `requireLinks` and the badges).

## R2 — Where the card's pictures are stored: two FK columns, not JSON

- **Decision**: Add two nullable columns to **both** `lesson_page_blocks` and `lesson_page_published_blocks`: `front_image_id` and `back_image_id`, each `REFERENCES lesson_images (id) ON DELETE RESTRICT`, with partial indexes. On the draft table a CHECK keeps them null for every type other than `FLIP_CARD`. Image ids travel in the request/response `content` (`front.imageId`, `back.imageId`) but are **stored only in the columns** (stripped from the stored JSONB), exactly like IMAGE blocks keep `image_id` out of `content`.
- **Rationale**: The spec requires library-picture protection identical to picture blocks (FR-006). An FK with `RESTRICT` makes "image in use" a database guarantee (including the race between the usage check and the delete, which `LessonImageService.delete` already maps from `DataIntegrityViolationException`). Joining `lesson_images` for the two columns gives the current `version` for the cache-busting URL with no extra query. Storing ids only in columns avoids two sources of truth.
- **Alternatives considered**:
  - *Reuse `image_id` for the front and add one column for the back* — rejected: breaks the meaning of `image_id` and the `(type='IMAGE') = (image_id IS NOT NULL)` check; asymmetric code.
  - *Ids inside JSONB, usages found with JSON operators* — rejected: no FK protection, needs a separate version lookup per read.
  - *A join table `block_images(block_id, image_id, role)` plus a published mirror* — rejected: two more tables and copy statements for at most two references.

## R3 — Content shape and validation (`FlipCardContent.normalize`)

- **Decision**: Stored content is
  `{front:{kind:"ICON",icon,label} | {kind:"IMAGE",alt,label}, back:{kind:"TEXT",text} | {kind:"IMAGE",alt}, color, size}`.
  A pure static normalizer (unit-tested in `FlipCardContentTest`, like `ButtonContent`) rebuilds it from a whitelist: plain text trimmed and control-free; `label` 0–60; `back.text` 1–120 (0 allowed only on create, `allowEmpty`); `alt` 0–200; `icon` ∈ fixed list (unknown → 422 on save; unknown on display → default); `color` ∈ `ButtonContent.COLORS`; `size` ∈ `ButtonContent.SIZES`; `kind` ∈ the two values per side. It returns the normalized content **and** the requested image ids so the service can check them and write the columns. A side of kind `IMAGE` requires its `imageId` (422 "Falta la imagen…"); a side of kind ICON/TEXT must not carry one (it is ignored and the column set to null, so switching kind clears the picture — spec US2 AS3).
- **Rationale**: Same "safe by construction" pattern as every other block; colours/sizes reuse the button palette per the spec's assumption and the existing mirrored constants.
- **Alternatives considered**: Rich text on the back (rejected by clarification: plain text only).

## R4 — Icon set

- **Decision**: A fixed list of 10 ids, mirrored in Java (`FlipCardContent.ICONS`) and `lib/pageBlocks.ts` (`FLIP_CARD_ICONS`), mapped to `lucide-react` icons (already a dependency) in one front-end map: `info` (Info), `lightbulb` (Lightbulb, default), `question` (CircleHelp), `book` (BookOpen), `star` (Star), `eye` (Eye), `message` (MessageCircle), `search` (Search), `sparkles` (Sparkles), `puzzle` (Puzzle).
- **Rationale**: Covers the spec's minimum of 8 theory-friendly icons; no new dependency; ids not tied to the icon library's names so the mapping can change.

## R5 — Visibility of incomplete cards

- **Decision**: A card is **complete** when its back is non-empty (text of ≥ 1 char, or a picture) and, if its front is a picture, that picture exists — `FlipCardContent.isComplete(block)`. Incomplete cards (only possible for a freshly created, never-edited card) are dropped from the public lesson view in `PublicPageAssembler`, at top level and inside groups, the same place non-playable activities are dropped. The preview uses the same assembler with admin content, so incomplete cards are hidden there too, matching what students would see.
- **Rationale**: FR-012 — only complete cards are shown and gate Continuar; keeping the filter server-side means the front-end gate never waits for a card that the learner can't see.

## R6 — Not secret

- **Decision**: `PageBlock.publicContent()` returns `viewContent()` unchanged for FLIP_CARD (front and back both included). No check endpoint, nothing stored.
- **Rationale**: Spec assumption — the back is theory, not an answer key. It keeps the flip instant (SC-003: no network call).

## R7 — Gating Continuar

- **Decision**: Extend `requiredActivityIds` (`lib/pageProgress.ts`) to also return the ids of `FLIP_CARD` blocks **at top level and inside groups' `children`** (activities never sit in groups, cards may). `FlipCardBlockView` calls the existing `useReportActivityDone(block.id, turnedOnce)` the first time it is turned; turning back does not undo it (`markDone` is idempotent and never removes). The blocked reason: if every remaining requirement is a card → new key `lessonView.continueBlockedCards` ("Gira todas las tarjetas para continuar."); otherwise the existing `lessonView.continueBlocked`. The `PageCompletionProvider` is already keyed by `page.id`, so a new visit starts unturned (FR-011). Signed-out visitors have no Continuar gate, and builder/preview have no provider, so nothing is recorded there (FR-013, FR-014).
- **Rationale**: Reuses the spec 078 mechanism verbatim; the only structural change is looking one level into groups.

## R8 — Flip rendering and accessibility

- **Decision**: `FlipCardBlockView` is a single `<button type="button" aria-pressed={showingBack}>` with an `aria-label` (label → front picture's alt → generic "Tarjeta interactiva") and an `aria-describedby`/live text that announces the back once turned. Two faces are absolutely stacked in a fixed-size square with Tailwind 4 3D utilities (`perspective-*`, `transform-3d`, `backface-hidden`, `rotate-y-180`) and a 400 ms `transition-transform` (`duration-400`); `motion-reduce:transition-none` gives an immediate switch (FR-015). The hidden face gets `aria-hidden` and `inert` so only the visible face is read. Sizes: `SMALL` 9 rem, `MEDIUM` 13 rem, `LARGE` 17 rem square, always `max-w-full` (FR-017); pictures `object-contain` inside the face; back text wraps, centered, font scaled per size. Card fill/border colour from the same colour classes as `ButtonBlockView`.
- **Rationale**: A button is the simplest keyboard/AT-correct control (Enter/Space built in). Fixed square sizes make rows look even (SC-005) and both sides equal-sized (clarified).
- **Alternatives considered**: `<details>`/disclosure pattern (rejected: cannot animate a flip in place); a JS animation library (rejected: CSS suffices, Simplicity First).

## R9 — Theory lessons and groups

- **Decision**: `TheoryBlocks.isAllowed` accepts `FLIP_CARD` at top level and inside a `GROUP`. The builder shows **Añadir tarjeta interactiva** on theory pages and in each group's add buttons. `PageLayout` needs no change (cards are ordinary leaf blocks, not in `noGroup`).
- **Rationale**: Theory pages are the main use case; a group of 2 cards per row and rows of 3 at top level are the intended layouts.

## R10 — Builder editing

- **Decision**: `FlipCardBlockEditor` (front kind toggle: icon grid or **Elegir imagen** via the existing `ImageLibraryDialog`, label, alt; back kind toggle: text field with counter or picture + alt; colour swatches and size selector reused from `ButtonBlockEditor`; live `FlipCardBlockView` preview that flips on click). `FlipCardBlockCard` in the block list shows a small front thumbnail and an **Incompleta** marker when the back is empty. Creating a card posts `{front:{kind:"ICON",icon:"lightbulb",label:""}, back:{kind:"TEXT",text:""}, color:"primary", size:"MEDIUM"}` and opens the editor.
- **Rationale**: Mirrors the button and image editors so the teacher meets nothing new; reuses the existing picker.
