# Quickstart: Validating Lesson Page Audio

Shapes and codes are in [contracts/api.md](./contracts/api.md); storage in [data-model.md](./data-model.md).

## Prerequisites

- Local setup from `CLAUDE.md` (PostgreSQL `kuky_dev`, Mailpit), teacher account promoted to `ADMIN`.
- Two short test clips: `perro.mp3` and `gato.m4a` (a few seconds each), plus a non-audio file renamed `fake.mp3` and a file over 10 MB.

```powershell
cd back-end; ./gradlew bootRun --args='--spring.profiles.active=local'
```

```powershell
cd front-end; npm run dev
```

Flyway applies `V60__lesson_audio.sql` on start.

## Automated checks

```powershell
cd back-end; ./gradlew test --tests "*AudioTypeSnifferTest" --tests "*BlockAudioTest"
```

Integration tests (`LessonAudioIntegrationTest`, extended `FlipCardBlockIntegrationTest`) run in CI against Postgres.

```powershell
cd front-end; npm run lint; npm run build
```

## Scenario 1 — Library (US3)

1. Builder (`/panel/paginas/{pageId}`) → add a button → **Añadir audio** → upload `perro.mp3`. Expected: listed first with name "perro" and its duration; play/pause works in the dialog.
2. Upload `fake.mp3` → refused, "Formato no permitido…". Upload the 10 MB+ file → refused, size message.
3. Rename the clip → name changes, nothing else.
4. Choose `perro.mp3` for the button, save. Add a flip card (picture front, text back "el perro"), attach the same clip, save. Reload the builder → both keep the clip; block cards show the speaker mark.
5. In the library, delete `perro.mp3` → refused, message names the page.

## Scenario 2 — Playback (US1)

1. **Publicar** the page; open `/lecciones/{lessonId}` signed out.
2. Click the button → clip plays, button shows playing. Click it again while playing → stops. Click again → plays from the start.
3. Turn the card → flips and plays. Turn it back → plays again from the start.
4. While the card's clip plays, click the button → card clip stops, button clip starts (never two at once).
5. Navigate to the next page mid-clip → audio stops.
6. DevTools → Network: the content request carries `?v=1`; a `Range` request returns `206`.

```powershell
curl.exe -s -D - -o NUL -H "Range: bytes=0-9" "http://localhost:8081/api/v1/lesson-audio/<id>/content?v=1"
```

Expected: `HTTP/1.1 206`, `Content-Range: bytes 0-9/<size>`, `Cache-Control: max-age=31536000, public, immutable`.

## Scenario 3 — Mute (US2)

1. On the page with audio: a speaker button sits left of the close X. On a page without audio: no speaker button.
2. Play a clip, press the speaker → silence at once, icon crossed out. Click the button / turn the card → no sound, card still flips, activities still check.
3. Go to the next page with audio → audio on again. Come back → on again. Reload → on.

## Scenario 4 — Activities and draft/publish

1. Link the audio button as an answer of an activity → clicking it plays **and** checks; after the right answer locks the answers, clicking does nothing.
2. Drag-and-drop item with audio: dragging it is silent; clicking it selects and plays.
3. Matching item (button) with audio: selecting plays.
4. Replace the clip's file in the library → public page (after reload) plays the new recording; URL `v` incremented.
5. Remove the audio from the button, don't publish → visitors still hear it; **Vista previa** doesn't; **Publicar** → visitors no longer hear it. Delete now succeeds only once no draft or published block uses it.

## Scenario 5 — Accessibility & edge cases

- Keyboard: Tab to the button/card, Enter/Space plays; screen reader name includes "con audio"; the mute toggle announces pressed state.
- OS "reduce motion": playing indicator static.
- Stop the back-end, click an audio button → page keeps working, a brief failure hint, no dialog.
- Flip card with audio but empty back → not shown to visitors, **Incompleta** in builder; no mute control if it was the only audio.
- Phone width: speaker and X both visible on the title line.
