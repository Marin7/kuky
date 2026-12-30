# Quickstart: Validating the Chat Conversation Activity

## Prerequisites

- PostgreSQL with `kuky_dev` and `kuky_test`, as described in `CLAUDE.md`.
- Two short recordings to upload as clips.
- A lesson with a published page that you can edit as the teacher.

```bash
cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'   # applies V73
cd front-end && npm run dev
```

## Automated checks

```bash
cd back-end && ./gradlew test
cd front-end && npm run lint && npm run build
```

Integration tests are skipped when `kuky_test` is unreachable. Confirm in the report that they ran.

## 1. Create and play (stories 1–3)

1. In the page builder, add a chat. The card says what is missing, and the public page does not show it.
2. Contact "Lucía". Message 1 with three options, message 2 with a written reply ("Soy de Rumanía"), message 3 without a reply. Add an explanation.
3. Try it in the builder, reorder two messages, save, reopen, then publish.
4. On the public page, choose a wrong option: it is marked and disabled, and nothing new appears.
5. Choose the right one: it becomes your message, and message 2 arrives.
6. Send an empty text (nothing happens), "Soy de Rumania" (wrong, the text stays) and "  soy de  rumanía " (right).
7. Message 3 and the explanation appear, and **Continuar** is enabled.
8. Reload. At the written reply, fail three times and use **Mostrar respuesta**.

## 2. Nothing is given away (SC-005)

1. Open the public page with the browser's network tools and look at the lesson response.
2. It has message 1 and its options only: no right option, accepted reply, explanation or later message.
3. A wrong reply answers just `{"correct": false}`.

## 3. Audio (story 4)

1. Change message 2 to an audio message, upload a clip and publish.
2. The mute control is there from the start, although message 1 is text.
3. Play, stop and replay the clip, also after the conversation ends. Its library name never appears.
4. Try to delete the clip from the library: refused, naming the page. Remove it from the draft only: still refused, because the published page uses it.
5. Replace the recording: the page plays the new one after a reload.

## 4. Lesson files and import (story 5)

1. `node content/lesson.mjs pull <lesson>` writes the chat, audio included. `apply` the file and compare with `show`: the conversation is the same.
2. Misspell `correct` and `check`: an error names the message. Remove a message's text: a warning.
3. `export` the lesson and confirm that the SQL file contains the chat's clip.
4. In **Importar actividad**, paste the example from [authoring-formats.md](contracts/authoring-formats.md), review the summary and create it. Then try one with a wrong `correct` and one with `audio`.

## 5. Look and accessibility

1. At 360 pixels wide: no horizontal scrolling, and long messages wrap.
2. On a slide page: the chat fits and scrolls inside itself; the page does not jump when a message arrives.
3. With only the keyboard: choose, write, send, play and reveal. Focus is never lost after a reply.
4. With reduced motion: messages appear at once.
5. With a screen reader: new messages are announced with their sender, and so is right or wrong feedback.
6. Two chats on one page work independently.

## 6. Nothing else changed

1. A page with each existing activity type still works, including **Mostrar respuesta** in fill-in, matching, sort, classify and find-the-errors.
2. The existing import examples still import.
