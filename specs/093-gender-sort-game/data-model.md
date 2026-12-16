# Data Model: Gender-sort game ("¿El o la?")

## Table `gender_sort_sets` (`V69__gender_sort_sets.sql`)

| Column | Type | Rules |
|--------|------|-------|
| `id` | `UUID` PK | `DEFAULT gen_random_uuid()` |
| `topic` | `TEXT NOT NULL DEFAULT ''` | `CHECK (char_length(topic) <= 60)` |
| `words` | `JSONB NOT NULL` | array of 10–60 entries, checked as `CASE WHEN jsonb_typeof(words)='array' THEN jsonb_array_length(words) BETWEEN 10 AND 60 ELSE false END` (same CASE trick as V68); always written already normalized by `GenderSortRules` |
| `display_order` | `INT NOT NULL` | contiguous 0..n-1, kept by the app under `pg_advisory_xact_lock(hashtextextended('gender-sort-order',0))`; non-unique index `gender_sort_sets_display_order_idx` |
| `created_at` / `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | `updated_at` set on every edit; it is the set's **version** |

No rows are inserted by the migration. The dev-only sample set lives in `db/dev/games_seed.sql`.

### `words` entry

```json
{ "id": "b7c1…", "word": "agua", "article": "EL", "hint": "", "note": "Es femenina, pero lleva el en singular: las aguas." }
```

| Field | Rules (`GenderSortRules`, mirrored in `lib/genderSort.ts`) |
|-------|-------------------------------------------|
| `id` | UUID. Kept if valid and unique within the request, otherwise assigned |
| `word` | `GameText.normalizeWordText(raw, 1, 30, 1)` → lower case (`Locale.ROOT`): Spanish letters, spaces, hyphens; ≥ 1 letter; no separator at either end or doubled |
| `article` | `EL` or `LA` (enum `Article`); required |
| `hint` | plain text 0–40 (`normalizePlainText`), `""` = none |
| `note` | plain text 0–150, `""` = none |

**Set rules**:
- 10–60 words; topic 0–60.
- No two words with the same `duplicateKey` = `fold(UPPER(word)) | fold(UPPER(hint))`: accents and case ignored, Ñ ≠ N.
- Order inside the set is the teacher's (the order players see is shuffled).

Errors → `422 VALIDATION_ERROR` with a Spanish message naming the row, e.g. "Palabra 4: …" or "Las palabras 3 y 9 están repetidas.".

## Entities

- **GenderSortSet** (record): `id, topic, words: List<GenderSortWord>, displayOrder, createdAt, updatedAt`; `version()` = `updatedAt` as an ISO string (exact microseconds, like spec 092).
- **GenderSortWord** (record): `id, word, article, hint, note`.
- **Article** (enum): `EL`, `LA`.
- **GameKind**: adds `GENDER_SORT("gender-sort")`.

## Round in progress (browser only, `useGenderSortRound`)

| Field | Meaning |
|-------|---------|
| `phase` | `START` → `PLAYING` → `FINISHED` (or `CHANGED` / `GONE` on 409/404) |
| `minutes` | 1, 2 or 3 (last choice kept on the page) |
| `wordIds` | the round's words: the whole set, or the missed ids for Repasar fallos |
| `order` | shuffled `wordIds` (R4) |
| `index` | position of the word in play |
| `results` | `wordId → RIGHT \| WRONG` for sorted words |
| `pending` | a sort awaiting its response (blocks a second sort) |
| `mistake` | `{word, article, note}` shown for ~2 s after a wrong sort |
| `deadline` | `Date.now()` time when the countdown ends; set when the first word flies in |
| `reveal` | `wordId → {article, note}`, filled by `reveal` at the end |

**Transitions**:
- `START` + Empezar → `PLAYING`; the first word flies in and the deadline is set.
- `PLAYING` + sort → `pending`. The response sets `results[wordId]`.
  - Right → `index++` at once.
  - Wrong → `mistake` for ~2 s or until Continuar/Enter, then `index++`.
- `index == order.length` or the countdown reaches 0 → the input is locked, `reveal` is called → `FINISHED`. Words without a result count as **not sorted**; a response arriving after time-up is ignored.
- `FINISHED` + Jugar otra vez → `START` with the whole set. Repasar fallos → `START` with the ids that are `WRONG` or not sorted (offered only if there are any). Siguiente → the next set, or the list.
- A 409 → `CHANGED` ("Esta lista ha cambiado", Jugar otra vez reloads the set). A 404 → `GONE` ("Esta lista ya no existe", back to the list). A 401 → sign-in invitation.

**Derived counts**:
- right = number of `RIGHT`
- wrong = number of `WRONG`
- left = `order.length − index`
- not sorted (at the end) = `order.length − |results|`
- time used = chosen duration − remaining time

## Teacher form (browser only, `GenderSortForm`)

- Rows `{id?, word, article: "EL" | "LA" | null, hint, note}`; a new row has no article until one is chosen, and it must be chosen before saving.
- The paste box appends rows (R7).
- Live checks: each row's word/hint/note rules, a duplicate key shared by two rows, and the total count (10–60, shown as "N palabras"). Saving is disabled while any check fails; the server re-checks everything.
