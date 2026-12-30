# Data Model: Face-to-Face Scene Activity

## Storage

No new table or column. A scene is one row of `lesson_page_blocks`, copied to `lesson_page_published_blocks` on publish.

Migration `V74__scene_blocks.sql`:

- `lesson_page_blocks_type_check`: add `SCENE`.
- `lesson_page_blocks_group_no_nesting_check`: add `SCENE`, so it can only be top level.

`audio_id` stays null; clips are named inside `content`, as in chats.

## Stored content

```json
{
  "prompt": "Habla con Paula.",
  "explanation": "«Me llamo» sirve para decir tu nombre.",
  "character": "Paula",
  "messages": [
    { "text": "¡Hola! Soy Paula.", "audioId": null, "reply": null },
    { "text": "¿Cómo te llamas?", "audioId": null,
      "reply": { "kind": "OPTIONS", "options": ["Tengo Ana", "Me llamo Ana", "Soy de Ana"], "correct": 1 } },
    { "text": "", "audioId": "5b0c…",
      "reply": { "kind": "TEXT", "answers": ["Soy de Rumanía", "Soy de {país}"] } },
    { "text": "¡Qué bien! ¡Hasta luego!", "audioId": null, "reply": null }
  ]
}
```

| Field | Rule when saving |
|-------|------------------|
| `prompt`, `explanation` | 0–300 characters, plain text |
| `character` | `Paula`, `Martin` or `Chica`; missing or anything else → 422 |
| `messages` | as in the [chat data model](../098-chat-conversation-activity/data-model.md): 0–10, text of 300 **or** a clip, reply null, `OPTIONS` or `TEXT` |

Unknown fields are dropped. A new scene is `Paula` with no messages.

## Completeness

A scene is **playable** when it has no problems. `SceneContent.problems` (Java) and `sceneProblems` (TypeScript) must return the same list: `NO_REPLY`, `EMPTY_MESSAGE`, `OPTIONS`, `CORRECT` and `ANSWERS`, with the meaning and order they have in the chat. `CONTACT` does not exist here.

## Views

| Reader | Sees |
|--------|------|
| Visitor, page | `prompt`, `character`, `hasAudio`, `opening` |
| Visitor, after a right reply or reveal | the next segment; the explanation only at the end |
| Teacher (builder, draft preview) | the full content with `audioVersion` on each audio line |

Segments and the public form of a message are the chat's.

## Learner state (browser only, never stored)

The chat's state, with one difference: `queue` is emptied by the learner.

| On screen | When |
|-----------|------|
| current line, latest reply, reply area | the line expects a reply |
| current line, latest reply, **Continuar** | the line expects none and more lines are queued |
| current line if it is the last, whole conversation, explanation | `done` |

```text
opening ──► line without reply ──Continuar──► line with reply ──send──► checking
                 ▲      ▲                         ▲    ▲                │  │  │
                 │      └──── more queued ────────┘    └ wrong / failed ┘  │  │
                 └───────────────── next segment ◄──────── right ──────────┘  │
                                                          right, no line left ─► done
last line, no reply ──────────────────────────────────────────────────────────► done
```

- `failed` and `stale` do not count as a try.
- After 3 wrong tries at a written reply, **Mostrar respuesta** takes the same path as a right reply.
- `done` is reported once every line has been on screen and every reply given.
