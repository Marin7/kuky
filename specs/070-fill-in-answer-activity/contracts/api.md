# API Contract: Fill-in-the-Answer Activity

Errors use the usual `{"error":"CODE","message":"…"}` shape.

## Teacher (existing endpoints, `/api/v1/admin/**`, ADMIN only)

- `POST /admin/lesson-pages/{pageId}/blocks` body `{"type":"FILL_ANSWER","content":{prompt,answers,explanation}}` → block (admin view). `parentId` present → 422. Page full → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`.
- `PUT /admin/lesson-page-blocks/{id}` body `{"content":{…}}` → block. Invalid content (blank/over-long prompt, 0 or >5 answers, blank/over-long answer, over-long explanation) → 422 `VALIDATION_ERROR`; nothing changes. Stored answers are the normalised, de-duplicated list.
- `PUT …/blocks/layout`: a FILL_ANSWER id is valid only as a top-level row entry; inside a `groups` entry → 422.
- `DELETE /admin/lesson-page-blocks/{id}`: as any block.

Admin block: `{id, type:"FILL_ANSWER", content:{prompt,answers,explanation}, row, …}`.

## Public (no authentication)

- `GET /api/v1/lessons/{id}`: a playable FILL_ANSWER appears as `{id, type:"FILL_ANSWER", content:{prompt}, row}`. No `answers`, no `explanation`. Non-playable ones are omitted.
- `POST /api/v1/lesson-page-blocks/{id}/check` body `{"answer":"soy"}` →
  `200 {"correct":true,"explanation":"…"}` (explanation only if non-empty) or `200 {"correct":false}`.
  Missing/non-text `answer` for a FILL_ANSWER → 422; `answer` longer than 500 chars → `{"correct":false}` (no length hint); unknown, non-activity or non-playable block → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`. For ACTIVITY blocks the contract is unchanged (`{buttonId}`).
- `POST /api/v1/lesson-page-blocks/{id}/reveal` (no body) → `200 {"answer":"<first accepted answer>","explanation":"…"}` (explanation only if non-empty). Unknown, wrong-type or non-playable → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`. Stores nothing. The "3 wrong tries" gate is not enforced here (spec: accepted).

`SecurityConfig`: `…/check` is already `permitAll`; add `…/reveal` (POST).
