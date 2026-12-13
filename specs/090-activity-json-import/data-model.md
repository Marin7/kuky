# Data Model: Import Page Activities from JSON

**No database changes.** An import creates ordinary rows in `lesson_page_blocks`: plain blocks, group blocks and one activity block. They are identical to blocks made by hand (FR-008). The import document itself is never stored.

## Import document (transient, request body text)

The full format is in [contracts/import-format.md](contracts/import-format.md).

- `format`, `version`: identify the format (version 1).
- `kind`: one of eight values. Each maps to a block type:

  | `kind` | Block type |
  |--------|------------|
  | QUESTION | `ACTIVITY` |
  | FILL_ANSWER | `FILL_ANSWER` |
  | MULTI_BLANK | `MULTI_BLANK` |
  | DRAG_DROP | `DRAG_DROP_LINKED` |
  | MATCHING | `MATCHING` |
  | SORT | `SORT` |
  | CLASSIFY | `CLASSIFY` |
  | FIND_ERRORS | `FIND_ERRORS` |

- `prompt`, `explanation`: copied into the activity content.
- `blocks[]`: `ImportBlock { localId, type ∈ BUTTON|TEXT|TEXT_INPUT|GROUP, fields }`.
- Kind fields: references to local ids, plus accepted answers, error marks and corrections.
- `layout?`: `{ rows: [[localId…]…] }`: top-level rows only (category titles stay inside their group).

## ImportPlan (in memory, `ActivityImport`)

The parsed, fully validated result. It is built once per request.

| Field | Meaning |
|-------|---------|
| `blocks: List<PlannedBlock>` | In creation order: category groups, then their title texts, then the other blocks. Each has `provisionalId`, `type`, normalized `content` (stored shape), `parentProvisionalId?`. |
| `activityType` | Stored block type. |
| `activityContent(Map<UUID,UUID> realIds)` | The activity's stored content (`ActivityContent` / `FillAnswerContent` / …), with provisional ids replaced by real ones. |
| `rows: List<List<UUID>>` | New top-level rows (provisional ids; the activity included). |
| `groups: Map<UUID, List<List<UUID>>>` | Each new category group → `[[its title text]]` (empty when it has no title). |
| `blockCount` | `blocks.size() + 1` (the activity). |

How a kind's fields map to the stored activity content:

| `kind` | Import fields → stored content |
|--------|--------------------------------|
| QUESTION | `answers` → `answerIds`; `correct` → `correctButtonId` |
| FILL_ANSWER | `input` → `inputId`; `accepted` → `answers` |
| MULTI_BLANK | `blanks[].input/accepted` → `blanks[].inputId/acceptedAnswers` |
| DRAG_DROP | `items` → `itemIds`; `targets[].input/accepts` → `targets[].id/acceptedIds` |
| MATCHING | `left`/`right` → `leftIds`/`rightIds`; `pairs` → `pairs[{leftId,rightId}]` |
| SORT | `order` → `itemIds` |
| CLASSIFY | `categories` → `categoryIds`; `items[].block/category` → `items[{id, categoryId}]` |
| FIND_ERRORS | `items[].block/wrong/correction` → `items[{id, wrong, correction}]` |

## ImportProblem (response DTO)

`{ path: string, message: string }`. The message is Spanish plain language. At most 50 problems are returned per document.

## Validation rules (enforced in `ActivityImport`, reusing existing classes)

1. **Text**: at most 200,000 characters after removing one code fence. It must be valid JSON whose top level is an object, and contain exactly one activity.
2. **Header**: `version` = 1; `format` is absent or equal to `kuky-activity`; `kind` is known.
3. **Block ids**: unique, matching `[A-Za-z0-9_-]{1,40}`, and not `activity`.
4. **Block contents**: normalized through `ButtonContent`, `TextInputContent`, and plain text → `RichTextDocument` (plus the length check). Each failure is reported at `blocks[i]`.
5. **References**: every reference resolves; the block type fits its role (table in import-format.md); no block plays two roles; every BUTTON and TEXT_INPUT is linked; every GROUP is a classify category; an unlinked TEXT is allowed only when `layout.rows` places it (sentence context); no reference can name an existing block (references are local names only, FR-013).
6. **Activity content**: normalized by the kind's existing class (limits, one-to-one pairs, duplicates, lengths), then checked as **playable** with the existing rules over in-memory blocks. A non-playable activity is a problem at path `activity`, with the specific reason (e.g. `ClassifyContent.Problem`).
7. **Layout**: when given, `PageLayout.validate(rows, groups, typeById)` over provisional ids (groups = category titles only), plus "every created top-level block placed exactly once". Without it, `defaultRows(kind)` applies (research R5).
8. **Page** (service, not pure): the page exists; the lesson is not THEORY; `existing + blockCount ≤ 100`.

## State

There is no new state. The page's draft flag (`has_unpublished_changes`) is set by the existing `lockForEdit`. The page's status becomes `CHANGED`, or stays `DRAFT`.
