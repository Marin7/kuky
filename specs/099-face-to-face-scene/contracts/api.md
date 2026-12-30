# API Contract: Face-to-Face Scene Activity

No new endpoints. Stored shape and limits: [data-model.md](../data-model.md). Everything not listed here is the [chat contract](../../098-chat-conversation-activity/contracts/api.md) with `SCENE` instead of `CHAT`.

## Teacher

`POST /api/v1/admin/lesson-pages/{pageId}/blocks` with `{"type": "SCENE", "content": {…}}`, and `PUT /api/v1/admin/lesson-page-blocks/{id}` with `{"content": {…}}`.

| Case | Answer |
|------|--------|
| unknown or missing `character` | 422 `VALIDATION_ERROR` |
| broken limit, text and clip together, equal options | 422 `VALIDATION_ERROR` |
| more than 10 messages | 409 `ACTIVITY_FULL` |
| clip not in the library | 404 `LESSON_AUDIO_NOT_FOUND` |
| inside a group, or on a theory lesson | 422 `VALIDATION_ERROR` |
| incomplete scene | saved |

`DELETE /api/v1/admin/lesson-audio/{id}` answers 409 `LESSON_AUDIO_IN_USE` when a draft or published scene uses the clip, and `usageCount` includes scenes.

## Public page

Only when the scene is playable:

```json
{
  "id": "…", "type": "SCENE", "row": 2,
  "content": {
    "prompt": "Habla con Paula.",
    "character": "Paula",
    "hasAudio": true,
    "opening": [
      { "step": 0, "text": "¡Hola! Soy Paula.", "reply": null },
      { "step": 1, "text": "¿Cómo te llamas?",
        "reply": { "kind": "OPTIONS", "options": ["Tengo Ana", "Me llamo Ana", "Soy de Ana"] } }
    ]
  }
}
```

It never contains the right option, accepted replies, explanation or any line after the next reply.

## Check and reveal

`POST /api/v1/lesson-page-blocks/{id}/check` and `/reveal` take and return the same as for a chat: `step` with `option` or `answer`; `next`, and `explanation` at the end. A scene that is not published, not playable or has no reply at that step answers 404 `LESSON_PAGE_BLOCK_NOT_FOUND`.

**Continuar** makes no request.
