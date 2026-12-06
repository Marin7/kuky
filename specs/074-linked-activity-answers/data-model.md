# Data Model: Linked Activity Answers

No table or column changes. `lesson_page_blocks` (V39+) only.

## ACTIVITY content (JSONB)

```json
{ "prompt": "", "explanation": "", "answerIds": ["uuid", "…"], "correctButtonId": "uuid|null" }
```

| Field | Rule |
|-------|------|
| `prompt` | 0–300, optional |
| `explanation` | 0–300 |
| `answerIds` | 0–4 UUIDs, distinct; each a `BUTTON` of the same page (top level or in a group), linked to no other activity (else 422; > 4 → `409 ACTIVITY_FULL`) |
| `correctButtonId` | null or one of `answerIds` (else 422) |

Playable ⇔ ≥ 2 `answerIds` resolving to existing buttons and `correctButtonId` among them.

## Lifecycle

| Event | Effect |
|-------|--------|
| Link/unlink/reorder/set correct | one content save, validated atomically under the page lock |
| Button deleted (incl. cascade from a deleted group) | id removed from `answerIds`; `correctButtonId` → null if it was it |
| Activity deleted | buttons untouched |
| Button moved/rearranged | no change |

## Legacy

Before V51 an activity's buttons had `parent_block_id = activity`. V51 re-parents them to top level (ids kept) and fills `answerIds`; `ACTIVITY` rows then have no children. `lesson_page_blocks_group_no_nesting_check` is unchanged.
