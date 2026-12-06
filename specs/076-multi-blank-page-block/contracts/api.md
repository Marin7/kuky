# API Contract: Multi-Blank Block

> **Revised 2026-12-06** (linked blanks; see [data-model.md](data-model.md)). All paths under `/api/v1`. Error shape `{"error":"CODE","message":"..."}`.

## Teacher (existing endpoints, `/admin/**`, ADMIN only)

| Call | Body | Notes |
|------|------|-------|
| `POST /admin/lesson-pages/{pageId}/blocks` | `{"type":"MULTI_BLANK","content":{…}}` | Top level only (`parentId` → 422); theory lesson → 422; page full → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`. Draft: `{"prompt":"","blanks":[],"explanation":""}`. |
| `PUT /admin/lesson-page-blocks/{id}` | `{"content":{…}}` | Needs ≥ 1 blank, each with ≥ 1 answer; ids must be unlinked TEXT_INPUT blocks of the page → else 422 `VALIDATION_ERROR`; > 10 blanks → 409 `ACTIVITY_FULL`. |
| list / layout / `DELETE` | unchanged | Admin responses carry `blanks` and, on each linked box, `activityId` + `activityRole: "BLANK"`. A `MULTI_BLANK` in a `groups` layout → 422. |

## Public lesson

`GET /lessons/{id}`: a playable block is `{id, type:"MULTI_BLANK", row, content:{prompt, blankIds}}`; each linked box has `activityId` and `activityRole:"BLANK"`. Non-playable blocks are omitted. No answers, no explanation.

## Check (existing endpoint extended, public, read-only)

`POST /lesson-page-blocks/{blockId}/check` — request `{"answers":["días","tardes","noches"]}` (one per id in `blankIds`, in order; empty string = unanswered).

Response `200`: `{"correct":false,"results":[true,false,true]}`; when all right and an explanation exists: `{"correct":true,"results":[true,true,true],"explanation":"…"}`.

| Case | Result |
|------|--------|
| unknown id / not a multi-blank / not playable | 404 `LESSON_PAGE_BLOCK_NOT_FOUND` |
| `answers` missing or length ≠ number of existing boxes | 422 `VALIDATION_ERROR` |
| typed text > 500 chars | that box is `false` |

No reveal endpoint (`…/reveal` → 404).
