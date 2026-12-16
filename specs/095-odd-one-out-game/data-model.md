# Data Model: Odd-one-out game ("El intruso")

## Table `odd_one_out_sets` (`V71__odd_one_out_sets.sql`)

| Column | Type | Rules |
|--------|------|-------|
| `id` | `UUID` PK | `DEFAULT gen_random_uuid()` |
| `topic` | `TEXT NOT NULL DEFAULT ''` | `CHECK (char_length(topic) <= 60)`; `''` = no topic |
| `groups` | `JSONB NOT NULL` | `CHECK (CASE WHEN jsonb_typeof(groups) = 'array' THEN jsonb_array_length(groups) BETWEEN 5 AND 30 ELSE false END)`; always written already normalized by `OddOneOutRules` |
| `display_order` | `INT NOT NULL` | contiguous 0..n-1, kept by the application under `pg_advisory_xact_lock(hashtextextended('odd-one-out-order', 0))` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | set to `now()` on every edit; `updated_at.toString()` is the set's **version** |

Index: `odd_one_out_sets_display_order_idx` on `(display_order)`, **not unique** (a move shifts positions with several updates).

No rows are inserted by the migration: production starts empty. The sample set lives in the dev-only `db/dev/games_seed.sql` (run by hand, never a Flyway location), guarded by `WHERE NOT EXISTS (SELECT 1 FROM odd_one_out_sets)`.

### `groups` JSON

```json
[
  {
    "id": "0b9e…",
    "items": [
      { "id": "1c2d…", "text": "perro" },
      { "id": "3e4f…", "text": "gato" },
      { "id": "5a6b…", "text": "mesa" },
      { "id": "7c8d…", "text": "caballo" }
    ],
    "intruderId": "5a6b…",
    "explanation": "La mesa no es un animal."
  }
]
```

- In the teacher's order. Exactly 4 items per group, in the teacher's order.
- `intruderId` is always the id of one of the group's own items.
- `explanation` is `""` when there is none.
- Every id (groups and items) is unique within the set.

## Entities (Java records, `games.model`)

- **`OddOneOutSet`** `(UUID id, String topic, List<OddOneOutGroup> groups, int displayOrder, Instant createdAt, Instant updatedAt)`
  - `version()` = `updatedAt.toString()`
  - `group(UUID)` → `Optional<OddOneOutGroup>`
- **`OddOneOutGroup`** `(UUID id, List<OddOneOutItem> items, UUID intruderId, String explanation)`
  - `item(UUID)` → `Optional<OddOneOutItem>`
  - `intruderIndex()` = the position of `intruderId` in `items` (for admin responses)
- **`OddOneOutItem`** `(UUID id, String text)`

## Validation (`OddOneOutRules`, pure; mirrored in `lib/oddOneOut.ts` — keep identical)

| Constant | Value |
|----------|-------|
| `MIN_GROUPS` / `MAX_GROUPS` | 5 / 30 |
| `ITEMS_PER_GROUP` | 4 |
| `TOPIC_MAX` | 60 |
| `ITEM_MAX` | 40 |
| `EXPLANATION_MAX` | 200 |
| `FORBIDDEN_ITEM_CHARS` | `,` `*` `\|` |

`normalizeGroups(List<GroupInput>)`, where each input is `(String id, List<ItemInput(String id, String text)> items, Integer intruderIndex, String explanation)`:

1. `null` list or a size outside 5–30 → "Una lista necesita entre 5 y 30 grupos (tiene N)."
2. Per group N:
   - `null` → "Grupo N: falta el grupo."
   - not exactly 4 items → "Grupo N: necesita exactamente 4 elementos."
   - each item M: `normalizePlainText(text, 40, required)`; a forbidden character → "Grupo N, elemento M: no puede contener comas, asteriscos ni barras verticales."
   - `intruderIndex` null or outside 0–3 → "Grupo N: marca cuál es el intruso."
   - two items with the same `duplicateKey` → "Grupo N: los elementos A y B están repetidos."
   - explanation: `normalizePlainText(…, 200, optional)`.
3. Ids: a group or item id is kept when it parses as a UUID and is not yet used in the set; otherwise a new UUID is assigned.
4. `intruderId` = the id of `items[intruderIndex]` after step 3.

Every failure is an `IllegalArgumentException` → 422 `VALIDATION_ERROR`.

`duplicateKey(text)` = `GameText.fold(GameText.collapse(text).toUpperCase(Locale.ROOT))`: case, accents and extra spaces ignored; Ñ ≠ N.

`judge(set, groupId, itemId)` → `Judgement(boolean correct, UUID intruderId, String explanation)`:
- a blank or malformed `groupId`, or one not in the set → 422 "Ese grupo no es de esta lista."
- an `itemId` not in **that** group → 422 "Ese elemento no es de este grupo."

## Round state (browser only, `useOddOneOutRound`; never stored)

| Field | Meaning |
|-------|---------|
| `start` | the start response: set id, number, total, topic, groups with items, version |
| `phase` | `START` → `PLAYING` → `FINISHED` |
| `minutes` | 0 (none), 2, 3 or 5; kept for Repasar fallos |
| `roundGroupIds` | the groups of this round (all, or the review subset) |
| `order` | `roundGroupIds` shuffled; `itemOrder[groupId]` = the 4 item ids shuffled |
| `index` | the current group |
| `pending` | a pick is in flight (pick lock) |
| `feedback` | `{groupId, pickedId, correct, intruderId, explanation}` while the answer is shown |
| `results[groupId]` | `{outcome: RIGHT \| WRONG, pickedId, intruderId, explanation}`; groups absent at the end are `UNANSWERED` |
| `deadline` / `startedAt` | countdown end (timed rounds) / start time for "time used" |
| `error` | `signedOut` \| `gone` \| `changed` \| `network` \| null |

Transitions:
- **Empezar** → `PLAYING` (shuffle; set the deadline if timed).
- **Pick** → `pending` → `feedback`.
- **Continue** (Continuar/Enter, or 2 s after a right pick) → the next group, or `FINISHED` after the last one.
- **Time up** → `FINISHED` (any pick still in flight is ignored).
- From `FINISHED`: **Jugar otra vez** (all groups), **Repasar fallos** (wrong + unanswered), **Siguiente** (next set).
