# API Contract: Games — "La rueda de letras"

All bodies are JSON. Errors use the project shape `{"error":"CODE","message":"…"}`.

**Access** (both rules already exist since spec 091, so `SecurityConfig` doesn't change):
- `/api/v1/games/**` requires any signed-in account (`authenticated()`); signed out gives **401**.
- `/api/v1/admin/games/**` falls under `/api/v1/admin/**` (`hasRole("ADMIN")`); other roles get **403**.

Path ids are strings parsed leniently: a malformed id gives the same 404 as an unknown one.

## Player endpoints

### `GET /api/v1/games/letter-wheel/wheels`

The wheels in the teacher's order. **Never** includes a word or a clue.

```json
200
[
  { "id": "6a1f…", "number": 1, "topic": "Palabras básicas", "letterCount": 27 },
  { "id": "0c9e…", "number": 2, "topic": "", "letterCount": 12 }
]
```

The list is empty (`[]`) when there are no wheels.

### `GET /api/v1/games/letter-wheel/wheels/{id}`

Opens a wheel: the start screen and the clues. **No words.**

```json
200
{
  "id": "6a1f…",
  "number": 1,
  "total": 2,
  "topic": "Palabras básicas",
  "letters": [
    { "letter": "A", "mode": "STARTS",   "clue": "Planta grande con tronco y ramas." },
    { "letter": "K", "mode": "CONTAINS", "clue": "Fruta verde por dentro y marrón por fuera." }
  ],
  "version": "2026-12-14T10:00:00.123456Z"
}
```

Errors: `404 LETTER_WHEEL_NOT_FOUND`.

### `POST /api/v1/games/letter-wheel/wheels/{id}/play`

Judges the game's whole answer history. Read-only: nothing is stored. Passes are never sent.

```json
{ "version": "2026-12-14T10:00:00.123456Z",
  "answers": [ {"letter":"A","answer":"arbol"}, {"letter":"K","answer":"coco"} ],
  "end": false }
```

```json
200 (still playing)
{
  "status": "PLAYING",
  "letters": [
    { "letter": "A", "state": "RIGHT" },
    { "letter": "B", "state": "PENDING" },
    { "letter": "K", "state": "WRONG", "word": "KIWI" }
  ],
  "right": 1, "wrong": 1, "pending": 25
}
```

```json
200 (finished: no pending letter, or "end": true)
{
  "status": "FINISHED",
  "letters": [
    { "letter": "A", "state": "RIGHT",   "word": "ÁRBOL", "given": "arbol" },
    { "letter": "B", "state": "PENDING", "word": "BARCO", "alternatives": ["BUQUE", "BARCA"] },
    { "letter": "K", "state": "WRONG",   "word": "KIWI",  "given": "coco" }
  ],
  "right": 1, "wrong": 1, "pending": 25
}
```

Rules:
- `word` appears only on `WRONG` letters while `PLAYING`, and on every letter once `FINISHED` (FR-013).
- `given` appears only once `FINISHED`, on answered letters.
- `alternatives` (the other accepted answers) appears only once `FINISHED`, on letters that have some.
- An answer is right when it matches `word` or any of the letter's other accepted answers — exactly, or only **close** (spec FR-007): then the letter also carries `close` (`TYPO` | `PLURAL`) and `closeTo` (the accepted word it was close to), as soon as it is answered (the letter is done, so this reveals nothing pending).
- Matching ignores case, accents (Á=A … Ú=Ü=U) and extra spaces; Ñ ≠ N; answers are cut to 60 characters before matching.

Errors:
- `400 VALIDATION_ERROR`: missing `version` or `answers` (bean validation).
- `422 VALIDATION_ERROR`: more answers than letters, a letter not in play, a letter answered twice, or a blank answer.
- `404 LETTER_WHEEL_NOT_FOUND`: the wheel was deleted.
- `409 LETTER_WHEEL_CHANGED`: `version` differs from the wheel's current one ("Esta rueda ha cambiado").

## Teacher endpoints (`/api/v1/admin/games/letter-wheel/wheels`)

Each letter carries `alternatives`: 0–4 other accepted answers (in a request it may be left out = none; blank entries are skipped, duplicates of the word or of each other dropped; each must fit the letter like the word, else 422 `VALIDATION_ERROR` naming the letter).

The admin response, used by every admin endpoint below:

```json
{
  "id": "6a1f…", "position": 1, "topic": "Palabras básicas", "letterCount": 27,
  "letters": [ { "letter": "A", "mode": "STARTS", "word": "ÁRBOL", "clue": "Planta grande con tronco y ramas.", "alternatives": [] } ],
  "updatedAt": "2026-12-14T10:00:00.123456Z"
}
```

| Method & path | Body | Success | Notes |
|---------------|------|---------|-------|
| `GET /` | — | 200 `[admin response]` in order | full letters included (tens of wheels × ≤ 27 rows) |
| `GET /{id}` | — | 200 admin response | 404 `LETTER_WHEEL_NOT_FOUND` |
| `POST /` | `{topic, letters:[{letter, mode, word, clue}]}` | 201 admin response | appended last; letters normalized and sorted alphabetically |
| `PUT /{id}` | same as POST | 200 admin response | replaces topic and all letters; bumps `updatedAt` (in-progress games get 409 on their next answer) |
| `PUT /{id}/position` | `{position}` (1-based, clamped) | 200 `[admin response]` in new order | advisory lock; shifts the wheels in between |
| `DELETE /{id}` | — | 204 | compacts positions; in-progress games get 404 on their next answer |

Validation errors on POST/PUT:
- `400 VALIDATION_ERROR`: missing `letters`, a body that can't be read, or an unknown `mode`.
- `422 VALIDATION_ERROR`: any rule in [data-model.md](../data-model.md) (section "Validation"). Messages start with "Letra X:" for letter rows.

## Error codes added to `GlobalExceptionHandler` and `CLAUDE.md`

| Code | Status | When |
|------|--------|------|
| `LETTER_WHEEL_NOT_FOUND` | 404 | unknown or malformed wheel id |
| `LETTER_WHEEL_CHANGED` | 409 | `play` with a stale `version` |
