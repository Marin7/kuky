# Data Model: Letter-wheel word game ("La rueda de letras")

## Table `letter_wheels` (`V68__letter_wheels.sql`)

| Column | Type | Rules |
|--------|------|-------|
| `id` | `UUID` PK | `DEFAULT gen_random_uuid()` |
| `topic` | `TEXT NOT NULL DEFAULT ''` | `CHECK (char_length(topic) <= 60)`; `''` = no topic |
| `letters` | `JSONB NOT NULL` | `CHECK (jsonb_typeof(letters) = 'array' AND jsonb_array_length(letters) BETWEEN 10 AND 27)`; shape below, always written already normalized |
| `display_order` | `INT NOT NULL` | contiguous `0..n-1`, kept by the application under the advisory lock `hashtextextended('letter-wheel-order', 0)` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | set to `now()` on every update; full-precision ISO string = **version** |

Index: `letter_wheels_display_order_idx (display_order)`, not unique (shifts take several updates). There is no unique constraint: two wheels may share a topic.

### `letters` JSON

The array is sorted in Spanish alphabetical order (`GameText.ALPHABET`: A … N, Ñ, O … Z). Each letter appears at most once.

```json
[
  { "letter": "A", "mode": "STARTS",   "word": "ÁRBOL",  "clue": "Planta grande con tronco y ramas." },
  { "letter": "K", "mode": "CONTAINS", "word": "KIWI",   "clue": "Fruta verde por dentro y marrón por fuera." },
  { "letter": "Ñ", "mode": "CONTAINS", "word": "ESPAÑA", "clue": "País donde está Madrid." }
]
```

## Entities (Java, `games` package)

- **`LetterWheel`** (record): `id`, `topic`, `List<WheelLetter> letters`, `displayOrder`, `createdAt`, `updatedAt`; `version()` = `updatedAt.toString()`, the same as `GuessWord`.
- **`WheelLetter`** (record): `char letter`, `Mode mode` (`STARTS` | `CONTAINS`), `String word` (normalized, upper-case; the main answer, shown to players), `String clue`, `List<String> alternatives` (0–4 other accepted answers, normalized like the word, never null; stored rows written before this field read as `[]`).
- **`GameKind`**: + `LETTER_WHEEL("letter-wheel")`.

## Validation: `LetterWheelRules` (pure, mirrored in `lib/letterWheel.ts`)

| Rule | Limit / behaviour | Error |
|------|-------------------|-------|
| Topic | trimmed, control chars → space, whitespace collapsed; 0–60 | 422 |
| Letters in play | 10–27 entries; each `letter` ∈ ALPHABET (input is upper-cased; an accented vowel such as `Á` is refused); no letter twice | 422 "Una rueda necesita al menos 10 letras (tiene N)." / "La letra X está repetida." |
| Mode | `STARTS` or `CONTAINS`; missing → `STARTS` | unknown value → 400 (unreadable body) |
| Word | `GameText.normalizeWordText(raw, 1, 30, 1)`: Spanish letters (any case, accented vowels, Ü, Ñ), spaces, hyphens; no leading/trailing hyphen, no double separator; stored upper-case | 422 "Letra B: …" |
| Fit | `STARTS`: `matchKey(word)` begins with the letter; `CONTAINS`: it contains the letter. `matchKey` folds Á→A … Ú/Ü→U and keeps Ñ | 422 "Letra B: la palabra no empieza por B." / "… no contiene la X." |
| Clue | trimmed, control chars → space, collapsed; 1–200 | 422 "Letra B: escribe la pista (máx. 200)." |

Every 422 message from the letter rules starts with "Letra X:" so that the teacher can find the row. The form validates every row live with the mirrored rules, so the server's message is a backstop.

Front-end mirror (keep identical): `WHEEL_MIN_LETTERS = 10`, `WHEEL_TOPIC_MAX = 60`, `WHEEL_WORD_MAX = 30`, `WHEEL_CLUE_MAX = 200`, `WHEEL_ANSWER_MAX = 60`, `TIMER_CHOICES = [180, 300, 600]`, `wordFitsLetter(word, letter, mode)`, built on `fold` from `lib/guessWord.ts`.

## Game state (never stored)

### Client (`useLetterWheelGame`)

| Field | Meaning |
|-------|---------|
| `start` | the start response: clues, version |
| `timerSeconds` | `null`, 180, 300 or 600 (chosen on the start screen) |
| `deadline` | `Date.now() + timerSeconds*1000`, or null |
| `answers` | `[{letter, answer}]` in the order given; the history sent to the server |
| `states` | the last server response: per-letter `PENDING`/`RIGHT`/`WRONG` (+ `word` on `WRONG`) |
| `active` | the active letter; moved by `nextPending` after an answer or **Pasar** |
| `reveal` | `{letter, word}` during the 3-second pause after a miss, else null |
| `phase` | `START` → `PLAYING` → `FINISHED` (or an error: `signedOut`, `gone`, `changed`, `network`) |

### Server judgement: `LetterWheelRules.judge(letters, answers, end)`

1. Validate the history (422 otherwise):
   - ≤ number of letters in play
   - each `letter` is in play and appears at most once
   - each `answer` is non-blank after trimming
2. For each letter in play, in wheel order:
   - no answer → `PENDING`
   - `matchKey(answer cut to 60) == matchKey(word)` → `RIGHT`
   - otherwise → `WRONG`
3. `status = FINISHED` when no letter is `PENDING` or `end == true`; else `PLAYING`.
4. Output per letter:
   - `{letter, state}`
   - `word` when `state == WRONG` or `FINISHED`
   - `given` (the answer as typed, trimmed) when `FINISHED` and answered
   - plus `right`, `wrong`, `pending` counts

### State transitions of a letter

```text
PENDING ──answer matches──▶ RIGHT   (final)
PENDING ──answer differs──▶ WRONG   (final; word revealed)
PENDING ──Pasar──▶ PENDING          (client only; comes back next lap)
PENDING ──game ends──▶ unanswered   (shown as such in the result)
```

### Game transitions

```text
START ──Empezar (timer choice)──▶ PLAYING
PLAYING ──last pending answered | Terminar (confirmed) | time out──▶ FINISHED
any ──409 LETTER_WHEEL_CHANGED──▶ changed (Jugar otra vez)   ──404──▶ gone (back to list)
any ──401──▶ signedOut (sign-in invitation)
FINISHED ──Jugar otra vez──▶ START (same wheel)   ──Siguiente──▶ START (next wheel) or list
```

## Dev seed (`db/dev/games_seed.sql`, not Flyway)

One wheel, topic "Palabras básicas", all 27 letters with beginner vocabulary. It uses `CONTAINS` for K, Ñ, W, X and Y, and is inserted only when `letter_wheels` is empty.
