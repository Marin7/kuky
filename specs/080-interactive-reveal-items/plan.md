# Implementation Plan: Interactive Flip Cards on Lesson Pages

**Branch**: `080-interactive-reveal-items` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/080-interactive-reveal-items/spec.md`

## Summary

Add a new lesson-page block type, **`FLIP_CARD`** ("tarjeta interactiva"). The **front** is a built-in icon or a library picture, plus an optional label. The **back** is either plain text (≤ 120 characters) or a library picture. Each card also has a colour and a size (S/M/L). Clicking the card flips it in place. Every card shown on a page must be turned once before a signed-in learner's **Continuar** is enabled.

How it fits the existing code:

- **Storage**: the card is an ordinary leaf block in the existing `lesson_page_blocks` stack. Arrangement, groups, block limits, draft/publish, preview and delete therefore all come for free.
- **Pictures**: two new FK columns (`front_image_id`, `back_image_id`, `ON DELETE RESTRICT`) on the draft and published block tables. This gives pictures the same "in use" protection as picture blocks.
- **Validation**: a pure `FlipCardContent.normalize` whitelists the content.
- **Theory lessons**: they now accept cards, at top level and inside groups.
- **Gating**: on the front-end, the existing spec 078 `PageCompletionProvider` mechanism is reused. A card reports itself done on its first flip, and `requiredActivityIds` now also looks inside groups.
- **Nothing new is stored**: no per-card answer, no check endpoint, no new endpoints at all.

Details: [research.md](research.md) (R1–R10), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, React 19 (front-end)

**Primary Dependencies**:
- Back-end: Spring Boot 3.5, `NamedParameterJdbcTemplate`, Flyway 11.
- Front-end: TanStack Start/Router, TailwindCSS 4 (3D transform utilities), Shadcn UI, react-i18next, `lucide-react` (icons), `@dnd-kit` (existing arrangement).
- **No new dependencies.**

**Storage**: PostgreSQL 18. One migration, `V59__flip_card_blocks.sql`:
- widens `lesson_page_blocks_type_check`;
- adds `front_image_id` / `back_image_id` (FK RESTRICT plus partial indexes) to both `lesson_page_blocks` and `lesson_page_published_blocks`;
- adds a CHECK that keeps those columns null on non-card rows.

**Testing**:
- JUnit 5 unit tests: `FlipCardContentTest`, `TheoryBlocksTest`, `PageBlockPublicContentTest`.
- Spring Boot integration tests (CI only): `FlipCardBlockIntegrationTest`, plus cases in `LessonImageIntegrationTest` and `PageDraftPublishIntegrationTest`.
- `npm run build` / `npm run lint`.
- Browser verification per the constitution ([quickstart.md](quickstart.md)).

**Target Platform**: Linux server (API) + SSR web front-end. Teacher on desktop; learners on desktop and phone.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**: The flip is instant and fully client-side, with no network call (SC-003: < 0.5 s; the animation is ~400 ms). Public lesson reads add two LEFT JOINs to the existing block query and no extra queries.

**Constraints**:
- Card text is plain and rendered as React text (no HTML).
- Pictures are protected by FK.
- Cards with an empty back are never shown to visitors.
- Turned state is never stored.
- Pages without cards behave exactly as before (SC-004).
- Java and TypeScript limits must stay mirrored.

**Scale/Scope**: ≤ 100 blocks per page; ≤ 10 children per group; up to 2 pictures per card; one teacher.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment | Status |
|-----------|------------|--------|
| I. Simplicity First | One new block type in the existing table and flows; no new endpoint, table or dependency. Two FK columns instead of a reference table or JSON scanning (R2). CSS-only flip (R8). | ✅ |
| II. Component-Driven UI | New named components: `FlipCardBlockView` (shared by the public page, builder preview and Vista previa), `FlipCardBlockEditor`, `FlipCardBlockCard`, `FlipCardIcon` (icon map). Reuses `ImageLibraryDialog` and the colour/size controls from `ButtonBlockEditor` (extracted into a shared `ColorSizePicker`). | ✅ |
| III. Evolution-Ready Architecture | API calls live in `lib/pageBlocks.ts` (`createFlipCardBlock`, reusing `updatePageBlock`); the gating rule lives in `lib/pageProgress.ts`; no fetches inside components. | ✅ |
| Workflow: browser verification | Quickstart scenarios 1–11 are run in the browser before tasks are closed. | ✅ |
| Workflow: no dead code | Colour/size controls are shared rather than copied; nothing is commented out. | ✅ |

Note: the constitution lists Bun and the Lovable Vite config, but the project uses npm (`CLAUDE.md`). That drift predates this feature and doesn't affect the gate.

**Post-design re-check**: ✅ No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/080-interactive-reveal-items/
├── plan.md              # This file
├── research.md          # Phase 0 — decisions R1–R10
├── data-model.md        # Phase 1 — columns, content shape, lifecycle
├── quickstart.md        # Phase 1 — validation scenarios
├── contracts/
│   └── api.md           # Phase 1 — FLIP_CARD content on existing endpoints
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/
└── V59__flip_card_blocks.sql                 # NEW — type check, 2×2 image columns, check, indexes

back-end/src/main/java/com/kuky/backend/lessons/
├── model/PageBlock.java                      # + front/back image id+version; viewContent() for FLIP_CARD
├── repository/PageBlockRepository.java       # select joins fi/bi; BLOCK_COLUMNS (+2); insert/update image columns
├── repository/LessonImageRepository.java     # findUsages also matches front/back columns in both tables
├── service/FlipCardContent.java              # NEW — normalize, ICONS, isComplete, image ids extraction
├── service/PageBlockService.java             # TYPE_FLIP_CARD: normalize, image checks, column writes, reject top-level imageId
├── service/TheoryBlocks.java                  # allow FLIP_CARD (top level + in GROUP)
└── service/PublicPageAssembler.java          # drop incomplete cards (top level + children)

back-end/src/test/java/com/kuky/backend/lessons/
├── FlipCardContentTest.java                  # NEW — pure normalizer tests
├── FlipCardBlockIntegrationTest.java         # NEW — create/update/group/theory/public filter/publish
├── TheoryBlocksTest.java                     # + FLIP_CARD cases
├── PageBlockPublicContentTest.java           # + FLIP_CARD content passes through
├── LessonImageIntegrationTest.java           # + in-use via card front/back (draft and published)
└── PageDraftPublishIntegrationTest.java      # + publish/discard copy card image columns

front-end/src/
├── lib/pageBlocks.ts                         # FlipCardBlock type, FLIP_CARD_* limits/icons, createFlipCardBlock
├── lib/pageProgress.ts                       # requiredActivityIds: + FLIP_CARD at top level and in group children
├── components/lessons/FlipCardBlockView.tsx  # NEW — flip button, faces, sizes, colours, a11y, reports done
├── components/lessons/FlipCardIcon.tsx       # NEW — icon id → lucide icon (default lightbulb)
├── components/lessons/BlockRenderer.tsx      # dispatch FLIP_CARD (top level and in groups)
├── components/admin/lessons/FlipCardBlockEditor.tsx  # NEW — front/back kind, icon grid, pictures, label, text, colour, size, preview
├── components/admin/lessons/FlipCardBlockCard.tsx    # NEW — builder list card with Incompleta marker
├── components/admin/lessons/ButtonBlockEditor.tsx    # colour/size controls shared with the card editor
├── components/admin/lessons/PageContentEditor.tsx    # "Añadir tarjeta interactiva" (incl. theory pages)
├── components/admin/lessons/GroupBlockCard.tsx       # per-group add button for cards
├── routes/lecciones.$lessonId.tsx            # blocked reason: cards-only message
└── i18n/locales/{es,en,ro}.ts                # strings for builder, card a11y names, blocked reason
```

**Structure Decision**: The existing web-application layout (`back-end/` Spring Boot + `front-end/` TanStack Start). All back-end changes stay in the `lessons` package; all front-end changes sit next to the existing block views and editors.

## Implementation Notes (for /speckit-tasks)

1. **Migration first**: everything else depends on the new columns. Extending `BLOCK_COLUMNS` in the same change keeps publish/discard correct.
2. **`PageBlockService`**:
   - On create/update for `FLIP_CARD`, call `FlipCardContent.normalize(content, allowEmpty)` to get the normalized content plus `{frontImageId, backImageId}`.
   - Verify each id exists (`LessonImageNotFoundException`) and write both columns (new repository method `setCardImages`).
   - A top-level `imageId` is a 422. `DataIntegrityViolationException` on insert or update maps to image-not-found, as for IMAGE blocks.
   - The existing `lockForEdit` already marks the draft changed.
3. **Public filter**: `PublicPageAssembler` drops incomplete cards in both the published view and the preview (`FlipCardContent.isComplete`).
4. **Gating**: `requiredActivityIds` flattens group children. Only `FLIP_CARD` is collected from children, because activities never sit in groups. `FlipCardBlockView` calls `useReportActivityDone(id, turnedOnce)`.
5. **Docs**: once implemented, add a **Flip cards** bullet to `CLAUDE.md`'s back-end notes and update the `/lecciones/{id}` and `/panel` rows.

## Complexity Tracking

No constitution violations; nothing to justify.
