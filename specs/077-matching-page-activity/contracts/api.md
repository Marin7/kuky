# API Contract: Matching Activity Block

All paths under `/api/v1`. Error shape `{"error":"CODE","message":"..."}`.

## Teacher (existing endpoints, `/admin/**`, ADMIN only)

| Call | Body | Notes |
|------|------|-------|
| `POST /admin/lesson-pages/{pageId}/blocks` | `{"type":"MATCHING","content":{…}}` | Top level only (`parentId` → 422); theory lesson → 422; page full → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`. Draft: `{"prompt":"","explanation":"","leftIds":[],"rightIds":[],"pairs":[]}`. |
| `PUT /admin/lesson-page-blocks/{id}` | `{"content":{…}}` | Ids must be BUTTON/TEXT/IMAGE blocks of the page, unlinked elsewhere, not on both sides, pairs consistent → else 422 `VALIDATION_ERROR`; > 10 per side → 409 `ACTIVITY_FULL`. |
| list / layout / `DELETE` | unchanged | Admin responses carry the full content and, on each linked block, `activityId` + `activityRole: "LEFT"|"RIGHT"`. A `MATCHING` inside `groups` of a layout → 422. |

## Public lesson

`GET /lessons/{id}`: a playable block is `{id, type:"MATCHING", row, content:{prompt, leftIds, rightIds}}`; each linked block (BUTTON/TEXT/IMAGE, top level or in a group) of a playable activity carries `activityId` and `activityRole`. Non-playable activities are omitted (their blocks stay ordinary). No pairs, no explanation.

## Check (existing endpoint extended, public, read-only)

`POST /lesson-page-blocks/{blockId}/check` — `{"pairs":["rightId|null", …]}`, one per id in `leftIds`, in order (`null`/empty = unpaired).

`200`: `{"correct":false,"results":[true,false,true]}`; all right with an explanation: `{"correct":true,"results":[true,true,true],"explanation":"…"}`.

| Case | Result |
|------|--------|
| unknown id / not matching / not playable | 404 `LESSON_PAGE_BLOCK_NOT_FOUND` |
| `pairs` missing or length ≠ number of existing left items | 422 `VALIDATION_ERROR` |
| unknown id, unpaired, or a right item used twice | that pair is `false` |

## Reveal (existing endpoint extended, public, read-only)

`POST /lesson-page-blocks/{blockId}/reveal` (no body) → `{"pairs":["rightId", …],"explanation":"…"}` (right id per left in `leftIds` order; `explanation` only when non-empty). Not matching / not playable → 404. The "3 wrong checks" gate is page behaviour only.
