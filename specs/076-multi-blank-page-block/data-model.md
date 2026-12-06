# Data Model: Multi-Blank Activity Block

> **Revised 2026-12-06**: the block is **linked**, like the other activities (specs 074–076): the blanks are existing `TEXT_INPUT` blocks of the page, not inline `___` gaps of an owned passage. The earlier self-contained design (passage with `___`) was dropped; V55 is unchanged (it only widens the type check).

No new table or column. A row of `lesson_page_blocks` with `type = 'MULTI_BLANK'`, `parent_block_id IS NULL`, `image_id IS NULL`.

## `content` (JSONB, teacher/admin shape)

```json
{
  "prompt": "Completa los saludos.",
  "blanks": [
    { "inputId": "<TEXT_INPUT block id>", "acceptedAnswers": ["días"] },
    { "inputId": "<TEXT_INPUT block id>", "acceptedAnswers": ["tardes"] }
  ],
  "explanation": "Buenos días hasta el mediodía…"
}
```

| Field | Rule |
|-------|------|
| `prompt` | optional instruction, plain text 0–300 |
| `blanks` | 0–10 entries in **check order** (over 10 → 409 `ACTIVITY_FULL`); 0 only for the fresh draft |
| `blanks[i].inputId` | UUID of a `TEXT_INPUT` block of the same page, not linked to any other activity, no repeats (service check → 422) |
| `blanks[i].acceptedAnswers` | 1–10 strings, trimmed, whitespace collapsed, 1–100 chars, de-duplicated by `matchKey` |
| `explanation` | plain text 0–300 |

## Derived state

- **Playable** ⇔ at least one linked `TEXT_INPUT` still exists on the page.
- **Public view**: `content = {prompt, blankIds:[existing box ids in order]}`; each existing linked box carries `activityId` + `activityRole: "BLANK"`. Answers and explanation never leave the admin API.
- **Check**: `results[i] = matchKey(typed[i]) ∈ { matchKey(a) | a ∈ acceptedAnswers of the i-th existing blank }`; `correct = all(results)`.
- **Cleanup**: deleting a linked box (or its group) removes its entry (`MultiBlankContent.without`); deleting the activity leaves the boxes; moving or rearranging never touches links.
