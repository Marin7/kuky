# Data Model: Games section and "Adivina la palabra"

## Game kinds (code, not data)

| Kind | Back-end | Path slug (API) | Front-end slug (URL) | Instances |
|------|----------|-----------------|----------------------|-----------|
| Adivina la palabra | `GameKind.GUESS_WORD` | `guess-word` | `adivina-la-palabra` | `guess_word_words` |

A game kind's name, icon, one-sentence description and how-to-play text live in the front-end catalog (`lib/games.ts`, with strings in `es.ts`/`ro.ts`). Its rules live in `GuessWordRules` (research R2, R7).

## Table `guess_word_words` (V67)

| Column | Type | Rules |
|--------|------|-------|
| `id` | `UUID PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `word` | `TEXT NOT NULL` | Stored **normalized**: trimmed, inner whitespace collapsed to one space, upper-case (`Locale.ROOT`). `CHECK (char_length(word) BETWEEN 2 AND 30)`. Character rules are enforced in the app (below). |
| `description` | `TEXT NOT NULL` | Trimmed, control characters removed, `CHECK (char_length(description) BETWEEN 1 AND 300)`. |
| `display_order` | `INT NOT NULL` | Contiguous `0..n-1`, kept by the app under the order lock. |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | Set on every edit. |

Constraints and indexes:
- `UNIQUE (word)`. A violation maps to `409 DUPLICATE_GUESS_WORD` (FR-018). Since words are stored upper-case, this is "equal ignoring case"; accents count (ARBOL ≠ ÁRBOL).
- An index on `(display_order)`. It is not unique, because the shifts in a move run as several updates and a unique constraint would need to be deferrable. Contiguity is guaranteed by the lock instead.

There are no foreign keys, and the table is unrelated to courses, units or lessons (clarification: no levels). The migration inserts **no rows**: the live site starts empty (FR-020).

## Word validation (`GuessWordRules.normalizeWord`, mirrored in `lib/guessWord.ts`)

1. Trim, then collapse runs of whitespace to a single space.
2. Allowed characters: `A–Z a–z Ñ ñ Á É Í Ó Ú Ü á é í ó ú ü`, space, hyphen. Anything else gives 422 `VALIDATION_ERROR`, and the message lists the offending characters (US3 scenario 2).
3. Length 2–30 after normalization; at least 2 **letters** (spaces and hyphens don't count).
4. No leading or trailing hyphen, and no two separators in a row (`"A--B"`, `"A -B"`); otherwise 422. This keeps the tile layout readable.
5. Upper-case with `Locale.ROOT`, so `ñ→Ñ` and `ü→Ü`.

`letterCount` = the number of letter characters (excluding spaces and hyphens), as shown on the player's cards.

## Description validation

Trimmed, control characters removed (newlines are kept as spaces), 1–300 characters. Empty or longer than 300 gives 400 (bean validation, `@NotBlank` / `@Size`) for the raw request, or 422 if it is empty after cleaning.

## Ordering (research R5)

Every mutation first takes `pg_advisory_xact_lock(hashtextextended('guess-word-order', 0))`.

- **Create**: `display_order = count(*)`, so the new word is last.
- **Move** to 1-based `position` p, clamped to `1..n`. With old index `o` and new index `t = p-1`:
  - `t < o`: `UPDATE … SET display_order = display_order + 1 WHERE display_order BETWEEN t AND o-1`
  - `t > o`: `UPDATE … SET display_order = display_order - 1 WHERE display_order BETWEEN o+1 AND t`
  - then set the word's `display_order = t`. Moving to the same place is a no-op.
- **Delete**: remove the row, then `UPDATE … SET display_order = display_order - 1 WHERE display_order > o`.
- **Edit**: word and description only; the position is unchanged.

`number` (player) and `position` (teacher) are both `display_order + 1`.

## Round (not stored)

### Move (request item)

Exactly one of:
- `{ "letter": "A" }`: a single base letter from the alphabet `ABCDEFGHIJKLMNÑOPQRSTUVWXYZ`. Upper or lower case is accepted; an accented letter is folded first (`á` → `A`).
- `{ "word": "mariposa" }`: a whole-word answer. Same allowed characters as the word, 1–60 characters after trimming.

`moves` holds at most 60 items (27 letters + 6 wrong words + slack); more gives 422. A malformed item (both fields, neither field, bad character) gives 422 `VALIDATION_ERROR`.

### Replay (`GuessWordRules.play(word, moves)`)

```
lives = 6; revealed = ∅; tried = []; wrongWords = []; status = PLAYING
for move in moves, while status == PLAYING:
  letter L:
    if L already in tried → ignore
    hit = any position p where fold(word[p]) == L
    tried += (L, hit)
    if !hit → lives -= 1
    if every letter position revealed → WON
    else if lives == 0 → LOST
  word W:
    key = fold(normalize(W))
    if key == fold(word) → WON
    else if key in wrongWords → ignore (no cost)
    else wrongWords += key; lives -= 1; if lives == 0 → LOST
```

Moves after the end are ignored.

### RoundState (response)

| Field | Meaning |
|-------|---------|
| `tiles` | One entry per character of the word: `{kind: "LETTER", char: "Á" \| null}`, `{kind: "SPACE"}` or `{kind: "HYPHEN"}`. While playing, `char` is non-null only for revealed letters (and carries its accent). Once ended, every letter's `char` is set. |
| `found` | Ended rounds only: one boolean per tile, true if the player revealed that letter by guessing. On a **win by Resolver**, letters not previously guessed are `false`, and the front end shows them in the "completed" colour. |
| `tried` | `[{letter, correct}]` in the order tried. |
| `wrongWords` | Normalized wrong answers, in the order tried. |
| `livesLeft` | 0–6 |
| `maxLives` | 6 |
| `status` | `PLAYING` \| `WON` \| `LOST` |
| `word` | Ended rounds only: the full word. **Never present while `PLAYING`.** |
| `version` | Not part of the response: the word's `updated_at` as a full-precision ISO-8601 string, returned by `GET /words/{id}` and sent back by the client with every `play`. A mismatch gives `409 GUESS_WORD_CHANGED` (FR-014a). |
| `lastMove` | The outcome of the final move, so the front end can announce it: `{type: "LETTER", letter, occurrences}`, `{type: "WORD", correct}` or `{type: "IGNORED"}` (a repeat). Null for an empty `moves` list. |

### Front-end round hook (`useGuessWordRound`)

It holds `moves[]` and the last `RoundState`. On each key press or Resolver submit it appends the move and calls `play`, then replaces the state with the response. Key presses are **serialized**, so a new request waits for the previous one. Repeated letters are blocked locally, so no request is sent for them. **Jugar otra vez** clears `moves`. A 401 switches the page to the sign-in invitation (R6). A 404 shows "Esta palabra ya no existe" with a link back to the list. A 409 `GUESS_WORD_CHANGED` shows "Esta palabra ha cambiado" with **Jugar otra vez**, which restarts from a fresh `GET`. The hook stores `version` from the start response and sends it with every `play`.

`version` must be compared as the exact `updated_at` string at microsecond precision; a value rounded to seconds would miss two edits within the same second.
