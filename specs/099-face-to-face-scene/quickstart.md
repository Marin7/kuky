# Quickstart: Validating the Face-to-Face Scene Activity

## Prerequisites

- PostgreSQL with `kuky_dev` and `kuky_test`, as described in `CLAUDE.md`.
- Two short recordings to upload as clips.
- A lesson with a published page that you can edit as the teacher, and a page with an existing chat.

```bash
cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'   # applies V74
cd front-end && npm run dev
```

## Automated checks

```bash
cd back-end && ./gradlew test
cd front-end && npm run lint && npm run build
```

Integration tests are skipped when `kuky_test` is unreachable. Confirm in the report that they ran.

## 1. Create and play (stories 1, 2 and 4)

1. In the page builder, add a face-to-face scene. Paula is selected; the card says what is missing, and the public page does not show it.
2. Line 1 without a reply, line 2 with three options, line 3 with a written reply ("Soy de Rumanía"), line 4 without a reply. Add an explanation.
3. Change the character to Chica and back: the lines stay. Try the scene, reorder two lines, save, reopen, then publish.
4. On the public page, line 1 shows with **Continuar**. Double-click it: only line 2 appears.
5. Choose a wrong option: it is marked and disabled, and Paula stays on line 2. Choose the right one: it appears in your bubble and line 3 replaces line 2.
6. Send an empty text (nothing happens), "Soy de Rumania" (wrong, the text stays) and "  soy de  rumanía " (right).
7. Line 4 appears with no **Continuar**; the whole conversation and the explanation can be read, and the page's own continue button is enabled.
8. Reload: the scene starts again. Fail the written reply three times and use **Mostrar respuesta**.
9. Disconnect the network and reply: you are told to try again, and it does not count as a try.

## 2. Nothing is given away (SC-005)

1. Look at the lesson response in the browser's network tools: lines 1 and 2 and the options only, with no right option, accepted reply or explanation.
2. A wrong reply answers just `{"correct": false}`.

## 3. Audio (story 3)

1. Change lines 1 and 3 to audio, upload the clips and publish.
2. Play, stop and replay. While it plays, the scene shows that the character is speaking. Neither the clip's name nor a transcript ever appears.
3. Press **Continuar** while line 1 plays: it goes silent.
4. At the end, play both clips from the conversation.
5. Mute the page: nothing plays.
6. Try to delete a clip from the library: refused. Remove it from the draft only: still refused, because the published page uses it.
7. Replace a recording: the page plays the new one after a reload.

## 4. Lesson files and import (story 5)

1. `node content/lesson.mjs pull <lesson>` writes the scene, audio included. `apply` the file and compare with `show`: no difference.
2. Set `character: "Lucía"` and `check`: an error names the three characters. Remove a line's text: a warning.
3. `export` the lesson and confirm that the SQL file contains the scene's clips.
4. In **Importar actividad**, paste the example from [authoring-formats.md](contracts/authoring-formats.md), review the summary and create it. Then try an unknown character and a line with `audio`.

## 5. Look and accessibility

1. All three characters at 360 pixels wide and on a desktop: no horizontal scrolling, a 300-character line wraps, and the bubble never covers the face.
2. On a slide page the scene fits, also at the end with 10 lines.
3. With only the keyboard: play, continue, choose, write, send and reveal. Focus is never lost.
4. With reduced motion, nothing moves, and it is still clear when the character is speaking.
5. With a screen reader: each new line is announced once with the character's name, and so is right or wrong feedback.
6. Two scenes with the same character on one page work independently.

## 6. Nothing else changed (SC-007)

1. The existing chat still paces its messages by itself, scrolls, checks, reveals and plays audio; its editor saves as before.
2. Pages with the other activity types and the existing import examples still work.
