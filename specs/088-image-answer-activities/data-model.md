# Data Model: Image answers for choice activities

No schema change, no migration. Everything lives in the existing `lesson_page_blocks.content` JSONB of an `ACTIVITY` block (draft) and its copy in `lesson_page_published_blocks` (published).

## ACTIVITY content (unchanged shape)

```json
{
  "prompt": "¿Cuál es la manzana?",
  "explanation": "La manzana es roja y redonda.",
  "answerIds": ["<image-uuid-1>", "<button-uuid>", "<image-uuid-2>"],
  "correctButtonId": "<image-uuid-1>"
}
```

| Field | Rule (normalizer `ActivityContent.normalize`, unchanged) | Rule (service `requireLinks`, widened) |
|---|---|---|
| `prompt` | 0–300, control chars stripped | — |
| `explanation` | 0–300 | — |
| `answerIds` | 0–4 distinct UUIDs, answer order (> 4 → 409 `ACTIVITY_FULL`) | each id is a **BUTTON or IMAGE** block of the same page (top level or in a group), linked by no other activity of any kind → else 422 |
| `correctButtonId` | UUID or null (**name kept**; means "correct answer", button or image) | when set, ∈ `answerIds` → else 422 |

## Derived values (pure helpers in `ActivityContent`)

- `ANSWER_TYPES = {"BUTTON", "IMAGE"}` (new constant).
- `existingAnswers(content, pageBlocks)`: linked ids that still exist as a block whose type ∈ `ANSWER_TYPES`, in answer order (was BUTTON only).
- `isPlayable(content, existing)`: unchanged — ≥ 2 existing answers and `correctButtonId` among them.

## Link relationship

- `BlockLinks.linkMap`: every `answerIds` entry → `(activityId, ANSWER)` — already type-agnostic; IMAGE answers now appear.
- A block belongs to at most one activity across all kinds (`linkedIdsOf`, unchanged).

## Lifecycle

| Event | Effect |
|---|---|
| Teacher links/unlinks/reorders/sets correct | `PUT /admin/lesson-page-blocks/{activityId}` with the full content; page marked draft-changed |
| Linked IMAGE (or its GROUP) deleted | `unlink`: id removed from `answerIds`; `correctButtonId` → null if it was that id (unchanged code path) |
| Activity deleted | linked images untouched |
| Image moved/rearranged | links unchanged |
| Library picture replaced | block keeps its link; new `version` shown |
| Library picture delete while used by the block | refused 409 `LESSON_IMAGE_IN_USE` (unchanged) |
| Publish / discard | content copied with the page (unchanged) |

## Public view (unchanged shape)

- ACTIVITY block: `content: {prompt}` only.
- Each existing answer of a **playable** activity — BUTTON or IMAGE — carries `activityId` and no `activityRole`.
- An IMAGE answer keeps its normal content `{imageId, version, alt, caption}`.
