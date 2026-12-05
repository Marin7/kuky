# API Contract: True/False Activity

Errors use the usual `{"error":"CODE","message":"…"}` shape.

## Teacher (existing endpoints, `/api/v1/admin/**`, ADMIN only)

- `POST /admin/lesson-pages/{pageId}/blocks` body `{"type":"TRUE_FALSE","content":{prompt,correct,explanation}}` → block (admin view). `correct` may be `null` on create (draft). `parentId` present → 422. Page full → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`.
- `PUT /admin/lesson-page-blocks/{id}` body `{"content":{…}}` → block. Invalid content (blank/over-long prompt, `correct` missing/not a boolean, over-long explanation) → 422 `VALIDATION_ERROR`; nothing changes.
- `PUT …/blocks/layout`: a TRUE_FALSE id is valid only as a top-level row entry; inside a `groups` entry → 422.
- `DELETE /admin/lesson-page-blocks/{id}`: as any block.

Admin block: `{id, type:"TRUE_FALSE", content:{prompt,correct,explanation}, row, …}`.

## Public (no authentication)

- `GET /api/v1/lessons/{id}`: a playable TRUE_FALSE appears as `{id, type:"TRUE_FALSE", content:{prompt}, row}`. No `correct`, no `explanation`. Non-playable ones are omitted.
- `POST /api/v1/lesson-page-blocks/{id}/check` body `{"choice":true}` →
  `200 {"correct":true,"explanation":"…"}` (explanation only if non-empty) or `200 {"correct":false}`.
  Missing/non-boolean `choice` for a TRUE_FALSE → 422; unknown, other-type-without-its-field or non-playable block → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`. ACTIVITY (`{buttonId}`) and FILL_ANSWER (`{answer}`) contracts are unchanged.

No new endpoint; `SecurityConfig` unchanged.
