# Data Model: Matching Activity Block

No new table or column. One migration (`V56__matching_blocks.sql`) widens two CHECK constraints on `lesson_page_blocks`: `type` gains `'MATCHING'`, and the no-nesting check lists `MATCHING` (top level only).

## MATCHING block content (JSONB)

```json
{
  "prompt": "Une cada palabra con su traducción",
  "explanation": "…",
  "leftIds":  ["uuid", "…"],
  "rightIds": ["uuid", "…"],
  "pairs": [{"leftId": "uuid", "rightId": "uuid"}]
}
```

| Field | Rule |
|-------|------|
| `prompt` | 0–300, control chars removed, trimmed |
| `explanation` | 0–300, same cleaning |
| `leftIds` | 0–10 distinct UUIDs; each an existing `BUTTON`/`TEXT`/`IMAGE` block of the same page, not linked to any other activity (service check) |
| `rightIds` | same rules; disjoint from `leftIds` |
| `pairs` | ≤ one per left id; `leftId ∈ leftIds`, `rightId ∈ rightIds`; a right id used at most once |

Over 10 left or right items → `409 ACTIVITY_FULL`; other violations → 422. The freshly created draft (all empty) is valid; playability is separate.

Mirrored in `front-end/src/lib/pageBlocks.ts` as `MATCHING_*` constants — keep identical.

## Derived (never stored)

- **Link map** (`BlockLinks.linkMap`): `blockId → (activityId, role LEFT|RIGHT)`.
- **Playable**: ≥ 2 existing left items, each with a pair whose right item exists.
- **Public view**: `{prompt, leftIds, rightIds}` (existing items only, in order).

## Lifecycle

- Deleting a linked block (or the group holding it): removed from the id lists and pairs (`without`); activity may become non-playable.
- Moving/rearranging blocks: links untouched.
- Deleting the activity: only the block row goes.
- Visitor state (selection, pairs, tries): client only, reset on reload.
