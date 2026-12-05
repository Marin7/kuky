# Research: Lesson Page Buttons

No `NEEDS CLARIFICATION` items remained after `/speckit-clarify`; the decisions below settle the planning-level choices that were deferred.

## R1 — Where button data lives

- **Decision**: In the existing `lesson_page_blocks.content` JSONB as `{"label": "...", "color": "primary", "size": "MEDIUM"}`; new `type` value `BUTTON`.
- **Rationale**: Same as spec 062's stated direction ("later block types widen the check, no new table per type"). Gives ordering, the 30-block limit, locking, cascade delete and the public read path for free. A button has no relation to anything else, so no FK/column is needed.
- **Alternatives**: a `lesson_page_buttons` table (duplicates ordering/limit/lock logic, rejected); a separate collection on the page outside the stack (contradicts spec: buttons sit among blocks).

## R2 — Palette

- **Decision**: Six ids: `primary` (site primary look), `blue`, `green`, `amber`, `red`, `slate`. Each maps front-end-side to a fixed pair of Tailwind classes (background, foreground) chosen for ≥ 4.5:1 contrast (white text on `primary`/`blue`/`green`/`red`/`slate`, dark text on `amber`). Default `primary`.
- **Rationale**: Spec Q1 chose a preset palette with automatic readable label color. Storing an **id**, not a hex value, keeps the server whitelist trivial and lets the palette be re-themed later without a data migration. Tailwind needs full class strings at build time, so they are written out statically in a lookup object (no string-built classes).
- **Alternatives**: store hex + compute contrast (needs a color picker, rejected by spec); store raw Tailwind class names (couples data to CSS, lets arbitrary strings in).

## R3 — Sizes

- **Decision**: Ids `SMALL | MEDIUM | LARGE`, default `MEDIUM`, mapped to height/padding/font-size classes (e.g. `h-8 px-3 text-sm`, `h-10 px-5 text-base`, `h-12 px-8 text-lg`) — clearly distinct at a glance (SC-003). Labels longer than the line wrap (`whitespace-normal`, `max-w-full`) so there is no horizontal scroll on phones (FR-014).
- **Rationale**: Matches the spec's three presets; enum strings match the project's uppercase convention (`type`, roles).
- **Alternatives**: numeric px sizes (spec rejects).

## R4 — Validation and safety

- **Decision**: `ButtonContent.normalize(JsonNode)` (pure static, unit-tested like `RichTextDocument`): label must be textual; ISO control characters stripped, newlines/tabs → space, trimmed; length 1–40 after trimming, else `IllegalArgumentException` → `422 VALIDATION_ERROR`; `color` and `size` must be in the allowed sets, else 422; any other keys are dropped. Result contains exactly `label`, `color`, `size`.
- **Rationale**: Same pattern and same error mapping as IMAGE alt/caption and TEXT, so `GlobalExceptionHandler` needs no change. Plain text only (never rendered as HTML) satisfies the "markup shown as typed" edge case.
- **Alternatives**: bean validation on a typed request DTO (the existing endpoint takes a generic `JsonNode content` per type; a typed DTO would fork the API).

## R5 — Public read path

- **Decision**: No change. `PageBlock.viewContent()` returns stored content unchanged for non-IMAGE blocks, and `LessonPageService` maps `b.type()` + `b.viewContent()` generically.
- **Rationale**: Confirmed by reading `PageBlock.java` and `LessonPageService`; avoids touching a verified public path.

## R6 — Unknown stored values

- **Decision**: The front-end lookup falls back to the default color/size for an unrecognized id (spec edge case); the server never stores unknown ids but a future palette change could orphan one.

## R7 — Inert but normal-looking button

- **Decision**: `<button type="button">` with no `onClick`, not `disabled`, normal cursor styling, keyboard-focusable with a visible focus ring. In the builder, preview uses the same component.
- **Rationale**: Spec Q4 (no disabled styling) and FR-014 (keyboard-reachable without triggering anything). `type="button"` guarantees it can never submit an enclosing form.
- **Alternatives**: `<a>`/`<div role=button>` (wrong semantics; the later link feature can switch element when a destination exists).

## R8 — Creating a button in the builder

- **Decision**: **Añadir botón** immediately creates the block with defaults (label "Botón", `primary`, `MEDIUM`) and opens it in the editor, same flow as `addImage` today.
- **Rationale**: Spec acceptance scenario 1 (new block with default label/color/size, ready to edit); reuses the proven append → reload → open-editor path, and the server remains the single place that enforces the limit.
- **Alternatives**: a local "new" editor row like text blocks (needs a second code path for an in-memory unsaved block; no benefit for a three-field block).
