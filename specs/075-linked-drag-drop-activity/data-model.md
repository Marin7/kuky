# Data Model: Linked Drag-and-Drop Activity

No table or column changes. `lesson_page_blocks` only; V52 widens two CHECK constraints:
`type IN (…, 'DRAG_DROP_LINKED')` and the "always top level" list of `lesson_page_blocks_group_no_nesting_check` (now `GROUP, ACTIVITY, FILL_ANSWER, TRUE_FALSE, DRAG_DROP, DRAG_DROP_LINKED`). The new block has `image_id` NULL and no children.

## DRAG_DROP_LINKED content (JSONB)

```json
{
  "prompt": "",
  "explanation": "",
  "itemIds": ["uuid", "…"],
  "targets": [ { "id": "uuid", "acceptedIds": ["uuid", "…"] } ]
}
```

| Field | Rule |
|-------|------|
| `prompt` | 0–300, optional instruction (control chars stripped, trimmed) |
| `explanation` | 0–300 |
| `itemIds` | 0–10 distinct UUIDs, each a `BUTTON` of the same page (top level or in a group) linked to no other activity (422); > 10 → `409 ACTIVITY_FULL` |
| `targets` | 0–10 entries, distinct `id`s, each a `TEXT_INPUT` of the same page linked to no other activity (422); > 10 → `409 ACTIVITY_FULL`; order = placement order |
| `targets[].acceptedIds` | 0–10 distinct ids, each ∈ `itemIds` (else 422) |

Unknown keys are dropped. A button cannot be both an item and a target (types differ); an id cannot appear twice across `itemIds` ∪ `targets[].id`.

**Playable** ⇔ ≥ 2 `itemIds` resolving to existing buttons, ≥ 1 `targets[].id` resolving to an existing text box, and every existing target has ≥ 1 `acceptedIds` among existing items.

## Derived (never stored)

| Name | Where | Meaning |
|------|-------|---------|
| link map | `BlockLinks.linkMap` | `blockId → (activityId, role ITEM|TARGET|ANSWER)` across `ACTIVITY` and `DRAG_DROP_LINKED` |
| `activityId`, `activityRole` | admin + public block JSON | set on a linked block (public: only for playable activities) |

## Lifecycle

| Event | Effect |
|-------|--------|
| Link/unlink/reorder/accepted change | one content save (`PUT`), validated atomically under the page lock |
| Button deleted (directly, or via group delete cascade) | removed from `itemIds` and from every `acceptedIds` |
| Text box deleted (directly or via group) | its `targets` entry removed |
| Activity deleted | blocks untouched (links vanish with the content) |
| Linked block moved / rearranged | no change |
