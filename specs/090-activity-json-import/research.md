# Research: Import Page Activities from JSON

No `NEEDS CLARIFICATION` remained in the Technical Context. These are the design decisions, each with its rationale and the alternatives considered.

## R1. Where the document is validated

- **Decision**: On the server, from the **raw pasted text** (`{text}` in the request body), for both the dry run and the import.
- **Rationale**:
  - The import runs against production, so the server must refuse bad input anyway.
  - Validating there lets the importer reuse the real normalizers and playability rules (FR-005), so the rules exist only once.
  - Sending the raw text puts fence stripping, the size limit and JSON-syntax reporting (line/column from Jackson) in one place.
- **Alternatives**:
  - Validate only in the browser: this would duplicate eight content validators in TypeScript.
  - Have the browser parse and send a JSON object: syntax errors would then be reported by a different parser than the one that validates.

## R2. Reporting every problem, not just the first

- **Decision**: `ActivityImport` walks the document and collects `ImportProblem{path, message}`. For each unit (a block, the activity, the layout) it calls the existing normalizer inside `try/catch`, turning an `IllegalArgumentException` / `ActivityFullException` message into one problem at that unit's path. Structural checks made by the importer itself (unknown reference, wrong role type, duplicate id, missing field) are reported field by field. Problems are capped at 50.
- **Rationale**: The existing normalizers stop at their first error and know nothing about JSON paths. One problem per unit, plus precise importer-level problems, meets FR-006 without rewriting the normalizers.
- **Alternatives**: Refactoring every normalizer to collect errors was rejected: too invasive for this feature.

## R3. Making playability checks work before anything exists

- **Decision**:
  - Give each planned block a provisional `UUID`.
  - Build the activity's stored-format content with those ids and normalize it.
  - Check playability with in-memory `PageBlock` records (type, content, parent, row) through the existing `isPlayable(content, pageBlocks)` / `ClassifyContent.problems(...)` / `ActivityContent.isPlayable(content, existingAnswers)`.
  - At import time, a map from provisional id to real id rewrites the content (`ActivityImport.Plan.activityContent(Map<UUID,UUID>)`).
- **Rationale**: Playability is part of what "valid" means (FR-005: never create an activity the card reports as incomplete), and the existing rules are pure functions over blocks, so they can run before any row exists.
- **Alternatives**:
  - Insert, check, and roll back: this needs a transaction even for the dry run, and the messages lose their paths.

## R4. Creating the rows

- **Decision**: `ActivityImportService` runs as one `@Transactional` method.
  - It calls `PageBlockService.create` for each block, which joins the outer transaction. Groups are created first, then their children with `parentId`, then the other blocks, then the activity (whose `requireLinks` now sees real blocks).
  - It finishes with one `applyLayout`: the existing top-level rows, unchanged, followed by the new rows, plus the existing group contents (imports create no groups besides classify categories, whose only child is their title).
- **Rationale**:
  - It reuses every existing guard (theory whitelist, block types, links, 100-block limit, draft-changed flag, page lock) with no second insert path to keep in sync.
  - `create` appends each block as its own row, and `applyLayout` then places them all in one step.
  - Any exception rolls back everything (FR-007, SC-003).
- **Alternatives**: A dedicated batch insert in `PageBlockRepository` would be faster but would duplicate validation; the speed is irrelevant at ≤ 100 blocks.

## R5. Default arrangement per kind

- **Decision**: These rules live in `ActivityImport.defaultRows(kind, …)`. The activity block always comes first. Sequences are cut into rows of at most `PageLayout.MAX_PER_ROW` (6).

  | Kind | Rows after the activity block |
  |------|-------------------------------|
  | QUESTION | the answer buttons |
  | FILL_ANSWER | the text box, on its own |
  | MULTI_BLANK | one row per text box |
  | DRAG_DROP | the items, then one row per target |
  | MATCHING | the left items, then the right items in shuffled order |
  | SORT | the items in document order (the public view shuffles them) |
  | CLASSIFY | the category groups in one row (each group holds its title text), then the items in shuffled order |
  | FIND_ERRORS | the items in document order |

  Shuffling uses `java.util.Random` seeded from the document's hash, so a dry run and the import give the same arrangement, and the summary can show it.
- **Rationale**: This follows FR-015. A seeded shuffle keeps the result deterministic and testable.
- **Alternatives**: An unseeded shuffle was rejected because it makes tests flaky and can differ between the check and the import.

## R6. Classify categories (the only groups) and sentence-context text

- **Decision**: A block of type `GROUP` may carry an optional `title`, which is created as a plain `TEXT` child (the category's name, as `classifyCategoryName` reads it). Groups exist **only** as classify categories: the format has no `layout.groups`, and a GROUP that is not a category is an error. Classify items can never sit inside a category group (they are always top-level), so `ClassifyContent.Problem` for that case cannot arise.
- **Decision (context text)**: Every BUTTON and TEXT_INPUT must be linked by the activity. A TEXT block may stay unlinked only when the document's explicit `layout.rows` places it. That is sentence context, e.g. rows `["t1","in1","t2"]` = "Yo" · box · "en Madrid". Without explicit rows, an unlinked TEXT is an error, because the default arrangement would have nowhere meaningful to put it. This check runs after the layout is read (T015).
- **Rationale**: In the builder, a category is a group whose first TEXT or BUTTON names it, so the import produces the same structure.
- **Alternatives**: A `name` field stored on the group was rejected: groups have no name column, and this would need a migration.

## R7. Plain-text blocks

- **Decision**: `{"type":"TEXT","text":"…"}` is converted into the rich-text document shape. Each line becomes a paragraph; an empty line between two lines is kept as an empty paragraph. The result is then passed through `RichTextDocument.normalize` and the usual 1–10,000 visible-character check. No markup is interpreted.
- **Rationale**: This follows the clarification (plain text only, FR-008), and it reuses the same normalization as text blocks made in the builder.

## R8. Format identification and versioning

- **Decision**: The document must contain `"format": "kuky-activity"` and `"version": 1`. Unknown fields are ignored. A missing `format` is tolerated when `version` is 1 and `kind` is present, because Claude sometimes leaves it out. Any other version is refused with "versión no compatible (se admite la 1)".
- **Rationale**: FR-011 and the edge cases. An explicit version lets the format change later.

## R9. Instructions for Claude: one source

- **Decision**:
  - `instructions.md` and eight example JSON files live in `back-end/src/main/resources/activity-import/`.
  - `ActivityImportInstructions` loads them once and replaces `{{…}}` placeholders with the limit constants of the content classes (e.g. `{{ACTIVITY_MAX_ANSWERS}}`, `{{MATCHING_MAX_ITEMS}}`).
  - It serves the result at `GET /api/v1/admin/activity-import/instructions` as `text/plain`.
  - `ActivityImportIntegrationTest` imports every example and asserts that each is playable (SC-005). A unit test asserts that no `{{` is left after substitution.
- **Rationale**: The limits stated to Claude cannot drift from the ones enforced (FR-010), and the examples are proven importable.
- **Alternatives**: A TypeScript constant in the front end was rejected: it would duplicate the limits and can't be tested against the real validator.

## R10. Error response shape

- **Decision**:
  - The dry run always answers `200 {problems:[…], blockCount}`, with an empty `problems` list when the document is valid. Page-level refusals (theory page, block limit) appear in `problems` too, so the dialog has one place to show them.
  - The import answers `201` with the page's top-level admin blocks. An invalid document gets `422 {"error":"ACTIVITY_IMPORT_INVALID","message":"<first problem>","problems":[…]}`.
  - Existing codes still apply for page-level errors: `404 LESSON_PAGE_NOT_FOUND`; `409 LESSON_PAGE_BLOCK_LIMIT_REACHED`; and `422 VALIDATION_ERROR` for a theory page.
- **Rationale**: It keeps the house `{error, message}` shape (clients that only read `message` still work) and adds `problems` for the dialog.
