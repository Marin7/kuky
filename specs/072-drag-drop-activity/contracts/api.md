# API Contract: Drag-and-Drop Activity

Base `/api/v1`. Errors as `{"error": CODE, "message": "..."}` (see `contracts/api.md` of the project; no new error codes).

## Teacher (existing endpoints, `type: "DRAG_DROP"`; ADMIN only, under `/admin/**`)

- `POST /admin/lesson-pages/{pageId}/blocks` — body `{type:"DRAG_DROP", content?}`. With no content the draft default is created (see data-model). `parentId` set → 422 ("solo puede estar en la página"). At 100 blocks → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`. `imageId` → 422.
- `PUT /admin/lesson-page-blocks/{id}` — body `{content}` = `{prompt, bank, blanks, explanation}`; must be complete/playable. Invalid → 422 `VALIDATION_ERROR` with a Spanish message (empty/over-long prompt, 0 or > 10 blanks, `blanks` count ≠ prompt blanks, empty bank, > 30 chips, empty/over-long/duplicate-id chip, blank with 0 or > 10 accepted ids, accepted id not in bank, over-long explanation). Response: the block with full admin content.
- Layout (`PUT …/blocks/layout`): `DRAG_DROP` in `groups` → 422; as a top-level row entry like any block.
- `DELETE /admin/lesson-page-blocks/{id}` — as any block.

## Public (no authentication)

### `GET /lessons/{id}` (existing)
Each page's `blocks` may contain
```json
{ "id": "…", "type": "DRAG_DROP", "row": 1,
  "content": { "prompt": "Yo ___ estudiante y ella ___ profesora",
               "bank": [ {"id": "c1", "label": "soy"}, {"id": "c2", "label": "es"} ],
               "bankReusable": false } }
```
Never `blanks` nor `explanation`. Non-playable blocks are omitted.

### `POST /lesson-page-blocks/{id}/check` (existing, extended)
Body for DRAG_DROP: `{"placements": ["c1", "c2"]}` — one entry per blank in order (chip id or `null`).

| Case | Response |
|------|----------|
| every blank holds an accepted chip | 200 `{correct:true, explanation?}` (explanation only when non-empty) |
| any blank wrong, empty or holds an unknown chip id | 200 `{correct:false}` — nothing else |
| `placements` missing/`null`, or length ≠ blank count | 422 `VALIDATION_ERROR` |
| unknown block, not DRAG_DROP/other type mismatch, or non-playable | 404 `LESSON_PAGE_BLOCK_NOT_FOUND` |

Read-only: nothing is stored. `POST …/reveal` is not offered for DRAG_DROP (404).
