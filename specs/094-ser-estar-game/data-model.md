# Data Model: choice-sort kinds ("¿El o la?" + "¿Ser o estar?")

## Table `choice_sort_sets` (after `V70__choice_sort_kinds.sql`)

V69 created this table as `gender_sort_sets`. V70 renames it and extends it (research R1).

| Column | Type | Rules |
|---|---|---|
| `id` | `UUID` PK | `DEFAULT gen_random_uuid()` |
| `kind` | `TEXT NOT NULL` | **new**. `CHECK (kind IN ('GENDER','SER_ESTAR'))` (`choice_sort_sets_kind_check`; widened by a later kind's migration). Set on insert, never updated. |
| `topic` | `TEXT NOT NULL DEFAULT ''` | `CHECK (char_length(topic) <= 60)` |
| `items` | `JSONB NOT NULL` | renamed from `words`. Array of 10–60 items (existing `CASE WHEN jsonb_typeof … BETWEEN 10 AND 60` check, renamed `choice_sort_sets_items_check`). Always written already normalized by `ChoiceSortRules`. |
| `display_order` | `INT NOT NULL` | contiguous 0..n-1 **per kind** (application-kept under the per-kind advisory lock) |
| `created_at` / `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | `updated_at` set on every update = the set's **version** |

Index: `choice_sort_sets_kind_order_idx ON (kind, display_order)`, not unique: moves shift positions in several updates. It replaces `gender_sort_sets_display_order_idx`.

V70 steps, in one transaction (Flyway default):
1. `ALTER TABLE gender_sort_sets RENAME TO choice_sort_sets`
2. `RENAME COLUMN words TO items`; rename the `topic`/`words` check constraints to `choice_sort_sets_*`.
3. `ADD COLUMN kind TEXT NOT NULL DEFAULT 'GENDER'`, then `ALTER COLUMN kind DROP DEFAULT`, then add the kind check.
4. Rewrite the items:
   ```sql
   UPDATE choice_sort_sets s SET items = (
     SELECT jsonb_agg(jsonb_build_object('id', e->'id', 'text', e->'word', 'choice', e->'article',
                                         'hint', e->'hint', 'note', e->'note') ORDER BY o)
     FROM jsonb_array_elements(s.items) WITH ORDINALITY AS x(e, o))
   ```
   Every row has 10–60 items, so the array is never empty and the items check still holds.
5. Drop the old index and create the `(kind, display_order)` one.

`updated_at` is **not** touched by V70. A round in progress across the deploy keeps its version; the API paths change anyway, so a stale page simply reloads.

## Item JSON (one element of `items`)

```json
{ "id": "uuid", "text": "Madrid ___ en España.", "choice": "ESTAR", "hint": "", "note": "estar: ubicación", "serForm": "es", "estarForm": "está" }

// `serForm` / `estarForm`: the two verbs offered for the sentence. SER_ESTAR: both required, letters and spaces, ≤ 30, case kept. GENDER: "". Sent with the item; the choice says which is right.
```

| Key | Rules |
|---|---|
| `id` | UUID, unique within the set. Kept across edits when the teacher's row sends a valid, unused id; otherwise assigned. |
| `text` | Normalized by the kind's `ItemFormat` (below). |
| `choice` | One of `SortKind.choices()` of the set's kind (`EL`/`LA`, `SER`/`ESTAR`). |
| `hint` | Plain text, 0–40 (`""` = none), shown with the item. |
| `note` | Plain text, 0–150 (`""` = none), shown only after the answer. |

## `SortKind` (Java enum; front-end mirror `SORT_KINDS` in `lib/choiceSort.ts`)

| Constant | API slug | Choices (left, right) | Format | Labels | Keys | Paste prefixes | Learner route |
|---|---|---|---|---|---|---|---|
| `GENDER` | `gender` | `EL`, `LA` | `WORD` | el / la | ← or E / → or L | `el `, `la ` | `/juegos/el-o-la` |
| `SER_ESTAR` | `ser-estar` | `SER`, `ESTAR` | `GAP_SENTENCE` | ser / estar | ← or S / → or E | `ser:`, `estar:` | `/juegos/ser-o-estar` |

The back end knows only the slug, the choices and the format. Labels, keys, colours, paste prefixes and routes are front-end config and i18n. The order of the choices is the order of the boxes (left, right).

## `ItemFormat` (Java enum; mirrored)

| Format | `text` rule | Max | Stored as | Shown completed |
|---|---|---|---|---|
| `WORD` | Spanish letters, spaces, hyphens; ≥ 1 letter; no leading/trailing or double separator (`GameText.normalizeWordText(raw, 1, 30, 1)`) | 30 | lower case, accents kept | `«label» text` → "**el** mapa" |
| `GAP_SENTENCE` | Control chars → spaces, collapse/trim; runs of ≥ 3 `_` → `___`; exactly one `___`; no other `_`; ≥ 1 letter outside the gap (`GameText.normalizeGapSentence(raw, 120)`) | 120 | as typed (case, punctuation) | `___` replaced by the label → "Madrid **estar** en España." |

## Set-level validation (`ChoiceSortRules.normalizeItems(kind, rows)`)

Same for all kinds, with Spanish messages naming the row ("Frase 3: …" for `GAP_SENTENCE`, "Palabra 3: …" for `WORD`) → 422 `VALIDATION_ERROR`:
- 10–60 rows ("Una lista necesita entre 10 y 60 frases/palabras (tiene N).").
- Each row: the text by format; `choice` present and in the kind's pair ("elige ser o estar" / "elige el o la"); hint ≤ 40; note ≤ 150.
- No two rows with the same `duplicateKey(text, hint)`: `fold(collapse(x).toUpperCase(ROOT))` of both, joined with `|`. Case, accents and extra spaces are ignored, Ñ ≠ N, punctuation counts. Message: "Las frases/palabras A y B están repetidas."
- Topic: plain text ≤ 60.

The front end mirrors the limits, both format checks, `duplicateKey` and the per-row problem list (`validateRows(kind, rows)`): `textEmpty`, `textChars`, `textLength`, `textEdges` (WORD), `gapMissing`, `gapMany`, `gapStray`, `gapNoLetters` (GAP_SENTENCE), `choice`, `hintLength`, `noteLength`, `duplicate`.

## Entities (domain)

- **Two-box sorting game ("choice sort")**: shared rules in code.
- **SortKind**: what a set trains; fixed per set.
- **ChoiceSortSet**: `(id, kind, topic, items, displayOrder, createdAt, updatedAt)`, plus `version()` = `updatedAt.toString()` and `item(id)`.
- **ChoiceSortItem**: `(id, text, choice, hint, note, serForm, estarForm)`.
- **Round in progress** (browser only, never stored): as in spec 093. It holds the shuffled order, the current item, the sort lock, the mistake being shown, the counts, the deadline, the right/wrong/unsorted per item, and the review set for Repasar fallos. The only change is that the hook takes `kind` for choices and labels in announcements.

## State transitions

- **Set**: created (kind fixed) → edited any number of times (version changes) → deleted. Its kind never changes. Its position moves only within its kind.
- **Round**: as in spec 093 (start → playing ⇄ mistake pause → finished → [Jugar otra vez | Repasar fallos | Siguiente]). Changed or missing set → `409` / `404` → "Esta lista ha cambiado" / "Esta lista ya no existe".
