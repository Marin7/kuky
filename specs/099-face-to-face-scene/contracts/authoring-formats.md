# Authoring Formats: Face-to-Face Scene Activity

Messages are written exactly as in a [chat](../../098-chat-conversation-activity/contracts/authoring-formats.md); `character` takes the place of `contact`.

## Lesson files (`content/`)

New helper `scene` in `content/lib/blocks.mjs`:

```js
scene({
  prompt: "Habla con Paula.",
  character: "Paula",
  messages: [
    { text: "¡Hola! Soy Paula." },
    { text: "¿Cómo te llamas?", options: ["Tengo Ana", "Me llamo Ana", "Soy de Ana"], correct: "Me llamo Ana" },
    { audio: "paula-de-donde-eres", answers: ["Soy de Rumanía", "Soy de {país}"] },
    { text: "¡Qué bien! ¡Hasta luego!" },
  ],
  explanation: "«Me llamo» sirve para decir tu nombre.",
})
```

| Case | Result of `check` and `apply` |
|------|-------------------------------|
| missing or unknown `character` | error naming the three allowed names, nothing is saved |
| the chat's errors (limits, unknown clip, `correct` not among the options…) | error, nothing is saved |
| incomplete scene | warning; it is saved and stays hidden from learners |

`show` and `pull` write the same form. `export` includes clips used only by scenes. `TRACKER.md` lists the activity as `scene`.

## JSON import (`kuky-activity`, version 1)

New kind `SCENE`:

```json
{
  "format": "kuky-activity",
  "version": 1,
  "kind": "SCENE",
  "prompt": "Habla con Paula.",
  "character": "Paula",
  "messages": [
    { "text": "¡Hola! Soy Paula." },
    { "text": "¿Cómo te llamas?", "options": ["Tengo Ana", "Me llamo Ana", "Soy de Ana"], "correct": "Me llamo Ana" },
    { "text": "¿De dónde eres?", "accepted": ["Soy de Rumanía", "Soy de {país}"] },
    { "text": "¡Qué bien! ¡Hasta luego!" }
  ],
  "explanation": "«Me llamo» sirve para decir tu nombre."
}
```

- `blocks` may be missing or empty, as for `CHAT`.
- An unknown or missing `character` is a problem at path `character`.
- `audio` is refused, and an incomplete scene too, with the chat's messages and paths.
- The summary starts with the character's name, then lists the lines as for a chat.
- The version stays 1.

## When to use which

The instructions for Claude and the lesson-writing guide say: a **scene** for talking in person with Paula, Martin or Chica (greetings, introductions, asking for things); a **chat** for messages, or when the other person is somebody else.
