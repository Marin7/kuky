> Each ser/estar item has `serForm` and `estarForm` (`""` for gender): required in teacher requests, returned by the teacher endpoints and by start (`items[]`). `sort` and `reveal` also return `form`, the right one.

# API Contract: Games — two-box sorting ("choice sort"), kinds `gender` and `ser-estar`

This contract **supersedes** `specs/093-gender-sort-game/contracts/api.md`; spec 093 never shipped. All bodies are JSON. Errors use the project shape `{"error":"CODE","message":"…"}`.

**Access** (unchanged since spec 091; `SecurityConfig` doesn't change):
- `/api/v1/games/**` requires any signed-in account, otherwise **401**.
- `/api/v1/admin/games/**` requires `ADMIN`, otherwise **403**.

**`{kind}`** is a kind slug: `gender` ("¿El o la?") or `ser-estar` ("¿Ser o estar?").
- An unknown slug → `404 CHOICE_SORT_SET_NOT_FOUND`.
- A set is only reachable under its own kind: a set id used with the other kind's slug → `404 CHOICE_SORT_SET_NOT_FOUND`.
- Path ids are parsed leniently: malformed = unknown = 404.

**Choices per kind**: `gender` → `EL` (left box), `LA` (right box). `ser-estar` → `SER` (left), `ESTAR` (right).

## Player endpoints

### `GET /api/v1/games/choice-sort/{kind}/sets`

The kind's sets in the teacher's order, numbered from 1 within the kind. **Never** includes an item text, a choice or a note.

```json
200
[ { "id": "6a1f…", "number": 1, "topic": "Ser y estar básicos", "itemCount": 14 } ]
```

`[]` when the kind has no sets.

### `GET /api/v1/games/choice-sort/{kind}/sets/{id}`

Opens a set. The items are in the teacher's order (the browser shuffles them). There is **no choice and no note**.

```json
200
{
  "id": "6a1f…",
  "kind": "SER_ESTAR",
  "number": 1,
  "total": 3,
  "topic": "Ser y estar básicos",
  "items": [
    { "id": "b7c1…", "text": "Madrid ___ en España.", "hint": "" },
    { "id": "d402…", "text": "Juan ___ aburrido.",    "hint": "ahora" }
  ],
  "version": "2026-12-16T10:00:00.123456Z"
}
```

`total` = the number of sets **of this kind** (used for Siguiente). Errors: `404 CHOICE_SORT_SET_NOT_FOUND`.

### `POST /api/v1/games/choice-sort/{kind}/sets/{id}/sort`

Judges one sort. Read-only; nothing is stored.

```json
{ "version": "2026-12-16T10:00:00.123456Z", "itemId": "b7c1…", "choice": "SER" }
```

```json
200
{ "correct": false, "choice": "ESTAR", "note": "estar: ubicación", "form": "está" }
```

`choice` is always the right one, and `note` is `""` when there is none.

Errors:
- `404 CHOICE_SORT_SET_NOT_FOUND`
- `409 CHOICE_SORT_SET_CHANGED` (version differs)
- `400 VALIDATION_ERROR` (blank `version`, `itemId` or `choice`; unreadable body)
- `422 VALIDATION_ERROR` (an `itemId` not in the set, or a `choice` that is not one of the kind's two, e.g. `"EL"` on a ser-estar set)

### `POST /api/v1/games/choice-sort/{kind}/sets/{id}/reveal`

Called when a round ends: every item's choice and note, in the teacher's order. Read-only.

```json
{ "version": "2026-12-16T10:00:00.123456Z" }
```

```json
200
{ "items": [ { "id": "b7c1…", "choice": "ESTAR", "note": "estar: ubicación" },
             { "id": "d402…", "choice": "ESTAR", "note": "" } ] }
```

Errors: `404`, `409 CHOICE_SORT_SET_CHANGED`, `400 VALIDATION_ERROR` (blank version).

## Teacher endpoints (`/api/v1/admin/games/choice-sort/{kind}/sets`)

### `GET /` — the kind's sets, in order

```json
200
[ { "id": "6a1f…", "kind": "SER_ESTAR", "position": 1, "topic": "Ser y estar básicos", "itemCount": 14,
    "items": [ { "id": "b7c1…", "text": "Madrid ___ en España.", "choice": "ESTAR", "hint": "", "note": "estar: ubicación" } ],
    "updatedAt": "2026-12-16T10:00:00.123456Z" } ]
```

### `GET /{id}` — one set (same shape). `404` if unknown or of another kind.

### `POST /` — create a set **of this kind** (appended last in the kind)

```json
{ "topic": "Ser y estar básicos",
  "items": [ { "text": "Madrid  ____ en España. ", "choice": "ESTAR", "hint": "", "note": "estar: ubicación" }, … ] }
```

→ `201` with the admin shape: texts normalized (here "Madrid ___ en España."), ids assigned.
- There is no `kind` in the body: the path decides it, and a `kind` property in the body is ignored.
- Invalid → `422 VALIDATION_ERROR` naming the row, e.g. "Frase 3: la frase debe tener un hueco (___).", "Frase 5: elige ser o estar.", "Las frases 2 y 7 están repetidas.", "Una lista necesita entre 10 y 60 frases (tiene 8)."

### `PUT /{id}` — replace topic and items

Same body. An `id` per item is optional and is kept when valid and unique. → `200`. This bumps `updated_at`, so rounds in progress get 409.
- The kind cannot change: the set is looked up under `{kind}`, so a set of another kind → `404`.
- Errors: `404`, `422`.

### `PUT /{id}/position` — move within the kind

`{ "position": 1 }` (1-based, clamped to 1..n of the kind) → `200` with the kind's full admin list in the new order. The other kind's order is untouched. Errors: `404`, `400` (missing position).

### `DELETE /{id}` — delete

→ `204`; the kind's positions are compacted. Error: `404`.

## Changes from spec 093

| Spec 093 | Now |
|---|---|
| `/api/v1/games/gender-sort/sets…` | `/api/v1/games/choice-sort/gender/sets…` (and `…/ser-estar/…`) |
| `/api/v1/admin/games/gender-sort/sets…` | `/api/v1/admin/games/choice-sort/{kind}/sets…` |
| `wordCount`, `words`, `word`, `wordId`, `article` | `itemCount`, `items`, `text`, `itemId`, `choice` |
| start response | + `kind` |
| unknown `article` → 400 (enum) | `choice` not in the kind's pair → **422** |
| `GENDER_SORT_SET_NOT_FOUND`, `GENDER_SORT_SET_CHANGED` | `CHOICE_SORT_SET_NOT_FOUND`, `CHOICE_SORT_SET_CHANGED` |

## Error codes

| Code | Status | When |
|------|--------|------|
| `CHOICE_SORT_SET_NOT_FOUND` | 404 | unknown kind slug; unknown or malformed set id; set of another kind |
| `CHOICE_SORT_SET_CHANGED` | 409 | `version` differs from the set's current `updated_at` |
