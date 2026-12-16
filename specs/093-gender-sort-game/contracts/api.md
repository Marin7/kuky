> Superseded by `specs/094-ser-estar-game/contracts/api.md` (choice-sort kinds) before release.

# API Contract: Games — "¿El o la?"

All bodies are JSON. Errors use the project shape `{"error":"CODE","message":"…"}`.

**Access** (both rules have existed since spec 091, so `SecurityConfig` doesn't change):
- `/api/v1/games/**` requires any signed-in account (`authenticated()`); signed out → **401**.
- `/api/v1/admin/games/**` falls under `/api/v1/admin/**` (`hasRole("ADMIN")`); other roles → **403**.

Path ids are parsed leniently: a malformed id gives the same 404 as an unknown one.

## Player endpoints

### `GET /api/v1/games/gender-sort/sets`

The sets in the teacher's order. **Never** includes a word, article or note.

```json
200
[
  { "id": "6a1f…", "number": 1, "topic": "Primeras palabras", "wordCount": 20 },
  { "id": "0c9e…", "number": 2, "topic": "", "wordCount": 12 }
]
```

The list is `[]` when there are no sets.

### `GET /api/v1/games/gender-sort/sets/{id}`

Opens a set: the start screen and the word cards. **No article, no note.** The words are in the teacher's order; the browser shuffles them.

```json
200
{
  "id": "6a1f…",
  "number": 1,
  "total": 2,
  "topic": "Primeras palabras",
  "words": [
    { "id": "b7c1…", "word": "agua",   "hint": "" },
    { "id": "d402…", "word": "cometa", "hint": "juguete" }
  ],
  "version": "2026-12-14T10:00:00.123456Z"
}
```

Errors: `404 GENDER_SORT_SET_NOT_FOUND`.

### `POST /api/v1/games/gender-sort/sets/{id}/sort`

Judges one sort. Read-only; nothing is stored.

```json
{ "version": "2026-12-14T10:00:00.123456Z", "wordId": "b7c1…", "article": "LA" }
```

```json
200
{ "correct": false, "article": "EL", "note": "Es femenina, pero lleva el en singular: las aguas." }
```

`article` is always the right article; `note` is `""` when there is none.

Errors:
- `404 GENDER_SORT_SET_NOT_FOUND`
- `409 GENDER_SORT_SET_CHANGED` (version differs)
- `422 VALIDATION_ERROR` (missing/blank `version` or `wordId`, or a `wordId` not in the set)
- `400 VALIDATION_ERROR` (missing or unknown `article`, unreadable body)

### `POST /api/v1/games/gender-sort/sets/{id}/reveal`

Called when a round ends. Returns every word's article and note, in the teacher's order. Read-only.

```json
{ "version": "2026-12-14T10:00:00.123456Z" }
```

```json
200
{ "words": [ { "id": "b7c1…", "article": "EL", "note": "Es femenina, pero lleva el en singular: las aguas." },
             { "id": "d402…", "article": "LA", "note": "" } ] }
```

Errors: `404 GENDER_SORT_SET_NOT_FOUND`, `409 GENDER_SORT_SET_CHANGED`, `422 VALIDATION_ERROR` (missing version).

## Teacher endpoints (`/api/v1/admin/games/gender-sort/sets`)

### `GET /` — list

```json
200
[ { "id": "6a1f…", "position": 1, "topic": "Primeras palabras", "wordCount": 20,
    "words": [ { "id": "b7c1…", "word": "agua", "article": "EL", "hint": "", "note": "Es femenina…" } ],
    "updatedAt": "2026-12-14T10:00:00.123456Z" } ]
```

### `GET /{id}` — one set (same shape). `404` if unknown.

### `POST /` — create (appended last)

```json
{ "topic": "Primeras palabras",
  "words": [ { "word": "Agua", "article": "EL", "hint": "", "note": "Es femenina…" }, … ] }
```

→ `201` with the admin shape (words normalized, ids assigned). Invalid → `422 VALIDATION_ERROR` naming the row; missing or unknown `article` → `400 VALIDATION_ERROR`.

### `PUT /{id}` — replace topic and words

Same body (an `id` per word is optional and kept when valid and unique) → `200`. This bumps `updated_at`, so rounds in progress get 409. Errors: `404`, `422`, `400`.

### `PUT /{id}/position` — move

`{ "position": 1 }` (1-based, clamped to 1..n) → `200` with the full admin list in the new order. Errors: `404`, `400` (missing position).

### `DELETE /{id}` — delete

→ `204`, positions compacted. Error: `404`.

## Error codes added

| Code | Status | When |
|------|--------|------|
| `GENDER_SORT_SET_NOT_FOUND` | 404 | unknown or malformed set id |
| `GENDER_SORT_SET_CHANGED` | 409 | `version` differs from the set's current `updated_at` |
