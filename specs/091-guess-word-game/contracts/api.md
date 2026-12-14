# API Contract: Games — "Adivina la palabra"

All bodies are JSON. Errors use the project shape `{"error":"CODE","message":"…"}`.

**Access**:
- `/api/v1/games/**` requires any signed-in account (`authenticated()`); signed out gives **401**.
- `/api/v1/admin/games/**` falls under the existing `/api/v1/admin/**` rule (`hasRole("ADMIN")`); other roles get **403**.

## Player endpoints

### `GET /api/v1/games/guess-word/words`

The words in the teacher's order. **Never** includes the word or its description.

```json
200
[
  { "id": "6a1f…", "number": 1, "letterCount": 8 },
  { "id": "0c9e…", "number": 2, "letterCount": 8 }
]
```

The list is empty (`[]`) when there are no words.

### `GET /api/v1/games/guess-word/words/{id}`

Starts a round. Returns the clue and the hidden layout.

```json
200
{
  "id": "0c9e…",
  "number": 4,
  "total": 4,
  "description": "Arco de colores que aparece en el cielo cuando llueve y sale el sol.",
  "tiles": [
    {"kind":"LETTER","char":null}, {"kind":"LETTER","char":null}, {"kind":"LETTER","char":null},
    {"kind":"LETTER","char":null}, {"kind":"SPACE"},
    {"kind":"LETTER","char":null}, {"kind":"LETTER","char":null}, {"kind":"LETTER","char":null},
    {"kind":"LETTER","char":null}
  ],
  "maxLives": 6,
  "version": "2026-12-14T10:00:00.123456Z"
}
```

`version` is the word's last-update time at full precision. The client sends it back with every `play`.

Errors:
- `404 GUESS_WORD_NOT_FOUND`: the id is unknown or malformed (parsed leniently, like progress ids).

### `POST /api/v1/games/guess-word/words/{id}/play`

Replays the round's whole move history and returns its state. Read-only: nothing is stored.

```json
{ "version": "2026-12-14T10:00:00.123456Z", "moves": [ {"letter":"A"}, {"letter":"t"}, {"word":"mariposa"} ] }
```

```json
200 (round still in progress)
{
  "status": "PLAYING",
  "tiles": [ {"kind":"LETTER","char":null}, {"kind":"LETTER","char":"A"}, … ],
  "tried": [ {"letter":"A","correct":true}, {"letter":"T","correct":false} ],
  "wrongWords": [],
  "livesLeft": 5,
  "maxLives": 6,
  "lastMove": {"type":"LETTER","letter":"T","occurrences":0}
}
```

```json
200 (round ended)
{
  "status": "WON",
  "tiles": [ {"kind":"LETTER","char":"M"}, {"kind":"LETTER","char":"A"}, … ],
  "found": [ false, true, false, false, false, false, false, true ],
  "word": "MARIPOSA",
  "tried": [ … ], "wrongWords": [], "livesLeft": 5, "maxLives": 6,
  "lastMove": {"type":"WORD","correct":true}
}
```

Errors:
- `400 VALIDATION_ERROR`: the body is missing or not JSON, or `version` is missing.
- `409 GUESS_WORD_CHANGED`: `version` no longer matches the word (the teacher edited it during the round). Checked before the moves.
- `422 VALIDATION_ERROR`: more than 60 moves, an item with both or neither of `letter`/`word`, a `letter` that isn't one letter of the alphabet, or a `word` that is empty, longer than 60 characters, or has characters other than letters, spaces and hyphens.
- `404 GUESS_WORD_NOT_FOUND`

**Invariant (tested)**: `word` is present, and every `char` is non-null, **only** when `status` is `WON` or `LOST`.

## Teacher endpoints (`/api/v1/admin/games/guess-word/words`)

### `GET /api/v1/admin/games/guess-word/words`

```json
200
[
  { "id": "6a1f…", "position": 1, "word": "MARIPOSA",
    "description": "Insecto con alas grandes y de colores que antes fue una oruga.",
    "letterCount": 8, "updatedAt": "2026-12-14T10:00:00Z" }
]
```

### `POST /api/v1/admin/games/guess-word/words`

```json
{ "word": "canción", "description": "Música con letra que se canta." }
```

Returns `201` with the `GuessWordAdminResponse` of the new word, which is stored as `CANCIÓN` and appended last.

### `PUT /api/v1/admin/games/guess-word/words/{id}`

Same body as create. Returns `200` with the updated word; its position is unchanged.

### `PUT /api/v1/admin/games/guess-word/words/{id}/position`

```json
{ "position": 1 }
```

`position` is 1-based and clamped to `1..count`. Returns `200` with the **whole list** in its new order, the same shape as `GET`, so the UI re-renders in one step.

### `DELETE /api/v1/admin/games/guess-word/words/{id}`

Returns `204`. The later words move up by one.

Errors (teacher):
- `400 VALIDATION_ERROR`: bean validation (`word` or `description` blank or too long, `position` missing).
- `422 VALIDATION_ERROR`: word rules (characters, fewer than 2 letters, separators); the message names the offending characters.
- `409 DUPLICATE_GUESS_WORD`: the normalized word already exists.
- `404 GUESS_WORD_NOT_FOUND`

## New error codes (add to `GlobalExceptionHandler` and the error-code list)

| Code | HTTP | When |
|------|------|------|
| `GUESS_WORD_NOT_FOUND` | 404 | Unknown or malformed word id (player and teacher) |
| `DUPLICATE_GUESS_WORD` | 409 | Create or edit would duplicate an existing word |
| `GUESS_WORD_CHANGED` | 409 | `play` was sent with an outdated `version` |

## Front-end routes

| Route | Content |
|-------|---------|
| `/juegos` | Game catalog (today one card: "Adivina la palabra"). Gated. |
| `/juegos/adivina-la-palabra` | **Palabra al azar** plus the numbered word cards, or "Todavía no hay palabras". Gated. |
| `/juegos/adivina-la-palabra/{wordId}?modo=lista\|azar` | The game board. Gated. The teacher's "Jugar" link from the panel opens it in list mode. |
| `/cuenta?volver=/juegos/…` | New optional, same-site-only return path after sign-in or registration. |

Gated routes are `noindex`, show nothing until the sign-in state is known, and show `GamesSignInGate` when signed out.
