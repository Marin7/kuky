# Data Model: Chat Conversation Activity

## Storage

No new table or column. A chat is one row of `lesson_page_blocks`, copied to `lesson_page_published_blocks` on publish.

Migration `V73__chat_blocks.sql`:

- `lesson_page_blocks_type_check`: add `CHAT`.
- `lesson_page_blocks_group_no_nesting_check`: add `CHAT`, so it can only be top level.

`audio_id` stays null for chats.

## Stored content

```json
{
  "prompt": "Responde a Lucía.",
  "explanation": "«Soy de» indica el origen.",
  "contact": "Lucía",
  "messages": [
    { "text": "¡Hola! ¿Cómo te llamas?", "audioId": null,
      "reply": { "kind": "OPTIONS", "options": ["Me llamo Ana", "Soy Rumanía", "Tengo Ana"], "correct": 0 } },
    { "text": "", "audioId": "5b0c…",
      "reply": { "kind": "TEXT", "answers": ["Soy de Rumanía", "Soy de Rumania"] } },
    { "text": "¡Qué bien! ¡Hasta luego!", "audioId": null, "reply": null }
  ]
}
```

| Field | Rule when saving |
|-------|------------------|
| `prompt`, `explanation` | 0–300 characters, plain text |
| `contact` | 0–40 characters |
| `messages` | 0–10; more → `409 ACTIVITY_FULL` |
| `messages[].text` | 0–300 characters |
| `messages[].audioId` | null or the UUID of an existing clip; never together with text (422); unknown clip → 404 |
| `reply` | null, `OPTIONS` or `TEXT` |
| `options` | exactly 3 entries of 0–100 characters; two equal non-empty ones → 422 |
| `correct` | null or 0–2; stored as null when that option is empty |
| `answers` | 0–5 of 1–100 characters; empty ones dropped, duplicates by `matchKey` removed |

Text is cleaned as in the other activities: control characters removed, line breaks become spaces, trimmed. Unknown fields are dropped, including `audioVersion`.

A new chat is created empty: no contact and no messages.

## Completeness

A chat is **playable** when it has no problems. `ChatContent.problems` (Java) and `chatProblems` (TypeScript) must return the same list.

| Problem | Meaning | Belongs to |
|---------|---------|------------|
| `CONTACT` | no contact name | conversation |
| `NO_REPLY` | no message expects a reply (also when there are no messages) | conversation |
| `EMPTY_MESSAGE` | neither text nor clip | message |
| `OPTIONS` | an option is empty | message |
| `CORRECT` | no right option marked | message |
| `ANSWERS` | no accepted reply | message |

## Segments

Consecutive contact messages are handed out together:

- **Opening**: from message 0 to the first message with a reply, inclusive.
- **Next after step N**: from message N+1 to the next message with a reply, inclusive, or to the end.
- The conversation **ends** when a segment's last message has no reply, or the segment is empty.

## Views

| Reader | Sees |
|--------|------|
| Visitor, page | `prompt`, `contact`, `hasAudio`, `opening` |
| Visitor, after a right reply or reveal | the next segment; the explanation only at the end |
| Teacher (builder, draft preview) | the full content with `audioVersion` on each audio message |

A message sent to visitors has `step`, `text` **or** `audioId` + `audioVersion`, and `reply`: `{kind: "OPTIONS", options}`, `{kind: "TEXT"}` or null. It never includes `correct` or `answers`.

## Learner state (browser only, never stored)

| State | Meaning |
|-------|---------|
| `shown` | the messages so far: contact messages and the learner's sent replies |
| `current` | the step waiting for a reply, or none |
| `wrongOptions` | options already tried at this step |
| `typed`, `wrongTries` | the text being written and its wrong tries at this step |
| `status` | `idle`, `checking`, `wrong`, `failed`, `stale` or `done` |

```text
opening shown ──► waiting for reply ──send──► checking
                        ▲   ▲                  │  │  │
                        │   └── wrong / failed ┘  │  │
                        └── next segment ◄─ right ┘  │
                                                     └─ right, no reply left ─► done
```

- `failed` (no connection) and `stale` (404) do not count as a try.
- After 3 wrong tries at a written reply, **Mostrar respuesta** takes the same path as a right reply.
- Moving to a new step resets `wrongOptions`, `typed` and `wrongTries`.
- `done` is reported once every remaining message is on screen.
