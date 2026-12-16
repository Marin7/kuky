# API Contract: Games — "El intruso" (odd one out)

All bodies are JSON. Errors use the project shape `{"error":"CODE","message":"…"}`.

**Access** (unchanged since spec 091; `SecurityConfig` doesn't change):
- `/api/v1/games/**` requires any signed-in account, otherwise **401**.
- `/api/v1/admin/games/**` requires `ADMIN`, otherwise **403**.

Path ids are parsed leniently: malformed = unknown = `404 ODD_ONE_OUT_SET_NOT_FOUND`.

**Secrecy rule**: only the `pick` response ever contains an `intruderId` or an `explanation` for players. The list and start responses never do, and there is **no reveal endpoint** (clarified 2026-12-16).

## Player endpoints

### `GET /api/v1/games/odd-one-out/sets`

The sets in the teacher's order, numbered from 1. **Never** includes an item.

```json
200
[ { "id": "6a1f…", "number": 1, "topic": "Mezcla", "groupCount": 6 } ]
```

`[]` when there are no sets.

### `GET /api/v1/games/odd-one-out/sets/{id}`

Opens a set. The groups and items are in the teacher's order; the browser shuffles both. There is **no intruder and no explanation**.

```json
200
{
  "id": "6a1f…",
  "number": 1,
  "total": 3,
  "topic": "Mezcla",
  "groups": [
    { "id": "0b9e…",
      "items": [ { "id": "1c2d…", "text": "perro" }, { "id": "3e4f…", "text": "gato" },
                 { "id": "5a6b…", "text": "mesa" },  { "id": "7c8d…", "text": "caballo" } ] }
  ],
  "version": "2026-12-16T10:00:00.123456Z"
}
```

`total` = the number of sets (used for Siguiente). Errors: `404 ODD_ONE_OUT_SET_NOT_FOUND`.

### `POST /api/v1/games/odd-one-out/sets/{id}/pick`

Judges one pick. Read-only; nothing is stored. The same group may be judged again (e.g. in Repasar fallos); the server does not track rounds.

```json
{ "version": "2026-12-16T10:00:00.123456Z", "groupId": "0b9e…", "itemId": "3e4f…" }
```

```json
200
{ "correct": false, "intruderId": "5a6b…", "explanation": "La mesa no es un animal." }
```

`intruderId` is always the right item. `explanation` is `""` when there is none.

Errors:
- `404 ODD_ONE_OUT_SET_NOT_FOUND`
- `409 ODD_ONE_OUT_SET_CHANGED` (version differs)
- `400 VALIDATION_ERROR` (blank `version`, `groupId` or `itemId`; unreadable body)
- `422 VALIDATION_ERROR` (a `groupId` not in the set, or an `itemId` not in that group — including an item of another group)

## Teacher endpoints (`/api/v1/admin/games/odd-one-out/sets`)

Admin set shape:

```json
{ "id": "6a1f…", "position": 1, "topic": "Mezcla", "groupCount": 6,
  "groups": [ { "id": "0b9e…",
                "items": [ { "id": "1c2d…", "text": "perro" }, { "id": "3e4f…", "text": "gato" },
                           { "id": "5a6b…", "text": "mesa" },  { "id": "7c8d…", "text": "caballo" } ],
                "intruderIndex": 2,
                "explanation": "La mesa no es un animal." } ],
  "updatedAt": "2026-12-16T10:00:00.123456Z" }
```

### `GET /` — every set, in order (admin shape)

### `GET /{id}` — one set (admin shape). `404` if unknown.

### `POST /` — create a set (appended last)

```json
{ "topic": "Mezcla",
  "groups": [ { "items": [ { "text": " perro " }, { "text": "gato" }, { "text": "mesa" }, { "text": "caballo" } ],
                "intruderIndex": 2, "explanation": "La mesa no es un animal." }, … ] }
```

→ `201` with the admin shape: texts normalized (trimmed, spaces collapsed, case and accents kept), ids assigned.

Invalid → `422 VALIDATION_ERROR` naming the group and item, e.g.:
- "Una lista necesita entre 5 y 30 grupos (tiene 3)."
- "Grupo 2: necesita exactamente 4 elementos."
- "Grupo 2, elemento 3: no puede contener comas, asteriscos ni barras verticales."
- "Grupo 4: marca cuál es el intruso."
- "Grupo 5: los elementos 1 y 3 están repetidos."
- "Grupo 6: la explicación puede tener como máximo 200 caracteres."

An unreadable body → `400 VALIDATION_ERROR`.

### `PUT /{id}` — replace the topic and groups

Same body. An `id` per group and per item is optional, and is kept when valid and unique in the set. → `200` (admin shape). This bumps `updated_at`, so rounds in progress get 409. Errors: `404`, `422`, `400`.

### `PUT /{id}/position` — move

`{ "position": 1 }` (1-based, clamped to 1..n) → `200` with the full admin list in the new order. Runs under `pg_advisory_xact_lock(hashtextextended('odd-one-out-order', 0))`. Errors: `404`, `400` (missing position).

### `DELETE /{id}` — delete

→ `204`; the positions after it are compacted (under the same lock). Error: `404`.

## Error codes added to `GlobalExceptionHandler` (and the **Error responses** note in `CLAUDE.md`)

| Code | Status | When |
|------|--------|------|
| `ODD_ONE_OUT_SET_NOT_FOUND` | 404 | unknown or malformed set id |
| `ODD_ONE_OUT_SET_CHANGED` | 409 | `version` ≠ the set's `updated_at` (set edited since the round started) |
