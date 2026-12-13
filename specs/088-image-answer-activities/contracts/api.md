# API contract changes: Image answers for choice activities

No new endpoint. Two existing endpoints change behaviour; error codes are the existing ones.

## 1. `PUT /api/v1/admin/lesson-page-blocks/{activityId}` (teacher)

Request body unchanged: `{ "content": { "prompt", "explanation", "answerIds": [...], "correctButtonId" } }`.

| Case | Before | After |
|---|---|---|
| `answerIds` contains an IMAGE block of the same page, unlinked | 422 | **200** |
| mix of BUTTON and IMAGE, ≤ 4 | 422 | **200** |
| `correctButtonId` = a linked IMAGE | 422 | **200** |
| id of a TEXT / TEXT_INPUT / FLIP_CARD / GROUP / activity block | 422 | 422 `VALIDATION_ERROR` ("Una respuesta debe ser un botón o una imagen de esta página.") |
| IMAGE already linked to another activity (any kind: choice, matching, sort, classify) | 422 | 422 `VALIDATION_ERROR` |
| IMAGE of another page | 422 | 422 |
| 5 answers | 409 `ACTIVITY_FULL` | 409 `ACTIVITY_FULL` |

Response: the admin block as today. A linked IMAGE block in `GET /admin/lesson-pages/{id}/blocks` (top level or as a group child) carries `"activityId": "<activity>"` and no `activityRole`.

## 2. `POST /api/v1/lesson-page-blocks/{activityId}/check` (public)

For an `ACTIVITY` block the body is now:

```json
{ "answerId": "<uuid of a linked button or image>" }
```

`{ "buttonId": "<uuid>" }` is still accepted (alias, for pages opened before the deploy).

| Case | Response |
|---|---|
| `answerId` (or `buttonId`) = the correct answer | 200 `{ "correct": true, "explanation"?: "..." }` |
| a wrong linked answer | 200 `{ "correct": false }` |
| neither field | 422 `VALIDATION_ERROR` "Elige una de las respuestas." |
| both fields, different ids | 422 `VALIDATION_ERROR` |
| both fields, same id | treated as one id |
| id not among the existing answers | 422 `VALIDATION_ERROR` |
| activity unknown / not playable / only in draft | 404 `LESSON_PAGE_BLOCK_NOT_FOUND` |

Other activity types ignore `answerId`, as they ignore `buttonId` today.

## 3. `GET /api/v1/lessons/{id}` (public) — shape unchanged

- An IMAGE block that is an existing answer of a **playable** activity carries `"activityId"` (no `activityRole`); its content stays `{imageId, version, alt, caption}`.
- The ACTIVITY block's content stays `{prompt}`. `answerIds`, `correctButtonId` and `explanation` never appear.
- IMAGE blocks not linked to a playable activity carry no `activityId`.

## Front-end UI contract (lesson page)

- Linked image answer: element with `role="button"`, `tabIndex=0` (−1 and `aria-disabled="true"` once the activity is locked), accessible name = alt text or "Respuesta N"; Enter and Space activate; click/activation only checks the answer.
- After a check: the activated image shows the right/wrong ring and icon; feedback and explanation appear as for button answers.
- Unlinked image: plain `<figure>`, not focusable, no `role`.
