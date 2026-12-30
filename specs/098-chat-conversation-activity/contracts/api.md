# API Contract: Chat Conversation Activity

No new endpoints. Stored shape, limits and segments: [data-model.md](../data-model.md).

## Teacher

`POST /api/v1/admin/lesson-pages/{pageId}/blocks` with `{"type": "CHAT", "content": {…}}`, and `PUT /api/v1/admin/lesson-page-blocks/{id}` with `{"content": {…}}`.

Responses carry the full content, with `audioVersion` on every audio message.

| Case | Answer |
|------|--------|
| broken limit, text and clip together, equal options | 422 `VALIDATION_ERROR` |
| more than 10 messages | 409 `ACTIVITY_FULL` |
| clip not in the library | 404 `LESSON_AUDIO_NOT_FOUND` |
| inside a group, or on a theory lesson | 422 `VALIDATION_ERROR` |
| incomplete conversation | saved |

`DELETE /api/v1/admin/lesson-audio/{id}` answers 409 `LESSON_AUDIO_IN_USE` when a draft or published chat uses the clip. `usageCount` counts a chat once per clip, even if two of its messages use it.

## Public page

The block inside the lesson, only when the chat is playable:

```json
{
  "id": "…", "type": "CHAT", "row": 2,
  "content": {
    "prompt": "Responde a Lucía.",
    "contact": "Lucía",
    "hasAudio": true,
    "opening": [
      { "step": 0, "text": "¡Hola! ¿Cómo te llamas?",
        "reply": { "kind": "OPTIONS", "options": ["Me llamo Ana", "Soy Rumanía", "Tengo Ana"] } }
    ]
  }
}
```

It never contains the right option, accepted replies, explanation or later messages.

## `POST /api/v1/lesson-page-blocks/{id}/check`

Request, for a chat:

```json
{ "step": 0, "option": 0 }
{ "step": 1, "answer": "soy de rumanía" }
```

Right:

```json
{ "correct": true,
  "next": [ { "step": 1, "audioId": "5b0c…", "audioVersion": 2, "reply": { "kind": "TEXT" } } ] }
```

Right, and the conversation ends:

```json
{ "correct": true,
  "next": [ { "step": 2, "text": "¡Qué bien! ¡Hasta luego!", "reply": null } ],
  "explanation": "«Soy de» indica el origen." }
```

Wrong: `{ "correct": false }`, nothing else.

- `next` is always present on a right reply, and may be `[]` at the end.
- `explanation` appears only at the end, and only when it is not empty.

| Case | Answer |
|------|--------|
| chat not published, not playable or unknown | 404 `LESSON_PAGE_BLOCK_NOT_FOUND` |
| `step` out of range, or that message expects no reply | 404 `LESSON_PAGE_BLOCK_NOT_FOUND` |
| `step` missing | 422 |
| `option` missing or not 0–2, for an options step | 422 |
| `answer` missing, for a written step | 422 |
| `answer` over 500 characters | `correct: false` |

## `POST /api/v1/lesson-page-blocks/{id}/reveal`

Request, for a chat: `{ "step": 1 }`. The body is optional for the other activities, as today.

```json
{ "answer": "Soy de Rumanía", "next": [ … ], "explanation": "…" }
```

- `answer` is the first accepted reply. `next` and `explanation` follow the rules above.
- An options step answers 422: a learner can always find the right one by trying.
- The "3 wrong tries" rule belongs to the page, not the server, as in the fill-in activity.

Both endpoints read the published version only and store nothing. Other activities' requests and responses do not change.
