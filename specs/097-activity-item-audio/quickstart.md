# Quickstart: Validate Audio on Activity Items

## Prerequisites

Local setup from `CLAUDE.md` (PostgreSQL with `kuky_dev` and `kuky_test`), and two or three short MP3 files.

```powershell
cd back-end; ./gradlew bootRun --args='--spring.profiles.active=local'
```

```powershell
cd front-end; npm run dev
```

## Automated checks

```powershell
cd back-end; ./gradlew test
```

```powershell
cd front-end; npm run lint; npm run build
```

Integration tests are skipped when `kuky_test` is unreachable; check that they actually ran. Expected coverage:

- Text, picture and text box: attach, read back, change, remove; unknown clip 404; malformed id 422; other types still ignore the key.
- Publish and discard carry the clip; a clip used by a text cannot be deleted.
- Item keys with and without audio; a sort activity of same-looking texts with different clips is playable and checks correctly.

## Browser scenarios

Contracts: [contracts/api.md](contracts/api.md). Model: [data-model.md](data-model.md).

1. **Attach** (US2): edit a text, choose **Añadir audio**, upload, save. The builder card shows the icon and plays the clip. Reopen the editor: the clip is there. Change only the audio and cancel: the unsaved-changes warning appears. Repeat for a picture and a text box.
2. **Draft rules** (US2): before **Publicar**, the public page has no icon and **Vista previa** has it. After publishing, both have it.
3. **Matching** (US1): listen to each left text; nothing is selected. Click the text itself: it is selected and silent. Match a pair, then replay the matched item.
4. **Choice** (US3): two audio buttons. Listen to both; no answer is marked. Click a label: it is checked and silent. Replay after solving.
5. **Drag-and-drop, sort, classify**: press an icon and move the pointer; no drag starts. Start a clip, then move the item; the clip continues. In classify, the icon of a placed item plays without returning it.
6. **Fill-in and multi-blank**: type, click the box's icon; the text stays. Replay after solving.
7. **Find the errors**: the icon does not mark the item.
8. **Same look, different clip**: a sort activity with three texts reading "Escucha" and different clips can be solved only in the right order.
9. **Mute**: a page whose only audio is on a text shows the mute control. Mute during playback: silence. Icons do nothing until unmuted.
10. **Unchanged**: a plain audio button still plays on click, flip cards play on turning, and a page without audio looks as before.
11. **Keyboard and screen reader**: Tab reaches the icon separately from its item; Enter and Space toggle it; its name says what it plays, without the library name.
12. **Layout**: on a phone (375 px), in a six-item row, in a group and on a slide page, the icon is visible, tappable and covers nothing. Spacing inside groups is unchanged.
13. **Delete protection**: deleting a clip used only by a text is refused and names the page.
14. **Content tool**: pull a page that has audio on a text and save it again; the clip is still there.
15. **Failure**: block the clip's request in the browser tools; the icon shows the failure briefly and the activity still works.
