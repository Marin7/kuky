# Authoring Formats: Chat Conversation Activity

Both formats use the limits in [data-model.md](../data-model.md) and name the right option by its text.

## Lesson files (`content/`)

New helper `chat` in `content/lib/blocks.mjs`:

```js
chat({
  prompt: "Responde a Lucía.",
  contact: "Lucía",
  messages: [
    { text: "¡Hola! ¿Cómo te llamas?", options: ["Me llamo Ana", "Soy Rumanía", "Tengo Ana"], correct: "Me llamo Ana" },
    { audio: "lucia-de-donde-eres", answers: ["Soy de Rumanía"] },
    { text: "¡Qué bien! ¡Hasta luego!" },
  ],
  explanation: "«Soy de» indica el origen.",
})
```

- `text` or `audio` (clip name in the library), not both.
- `options` + `correct`, or `answers`, or neither for a message without a reply.
- Placed like any other activity: in a page row, never in a group or on a theory lesson.

| Case | Result of `check` and `apply` |
|------|-------------------------------|
| broken limit, unknown clip, `correct` not among the options, `options` together with `answers`, unknown field | error, nothing is saved |
| incomplete conversation | warning, naming the message; it is saved and stays hidden from learners |

`show` and `pull` write the same form, including unfinished chats. Applying a pulled file leaves the conversation unchanged. `export` includes the clips used only by chats. `TRACKER.md` lists the activity as `chat`.

## JSON import (`kuky-activity`, version 1)

New kind `CHAT`:

```json
{
  "format": "kuky-activity",
  "version": 1,
  "kind": "CHAT",
  "prompt": "Responde a Lucía.",
  "contact": "Lucía",
  "messages": [
    { "text": "¡Hola! ¿Cómo te llamas?", "options": ["Me llamo Ana", "Soy Rumanía", "Tengo Ana"], "correct": "Me llamo Ana" },
    { "text": "¿De dónde eres?", "accepted": ["Soy de Rumanía"] },
    { "text": "¡Qué bien! ¡Hasta luego!" }
  ],
  "explanation": "«Soy de» indica el origen."
}
```

- `accepted` matches the name the other import kinds use.
- `blocks` may be missing or empty for this kind only. Any block it contains is reported as not belonging to the activity.
- `audio` or `audioId` in a message is a problem: "La importación no admite audio: añádelo después en el editor."
- Problems use paths such as `contact` and `messages[1].correct`. An incomplete chat is refused.
- The summary shows each message, then its replies: `✓`/`✗` per option, or `→` and the accepted replies.
- The version stays 1: existing documents remain valid.
