# Quickstart: validating the linked drag-and-drop activity

Prereqs: Postgres + Mailpit per CLAUDE.md; back-end `./gradlew bootRun --args='--spring.profiles.active=local'`, front-end `npm run dev`; sign in as the teacher.

1. **Tests**: `./gradlew test` (unit: `LinkedDragDropContentTest`, `PageLayoutTest`, `PageBlockPublicContentTest`; integration tests run in CI). `npm run lint && npm run build` in `front-end/`.
2. **Link flow**: in `/panel/paginas/{pageId}` add 3 buttons (one inside a group) and 2 text boxes, then **Añadir actividad de arrastrar con bloques**. Pick the buttons as items and the text boxes as targets, set accepted items. Blocks show "Elemento de una actividad" / "Destino de una actividad" naming the activity; blocks linked to another activity (of either kind) are not offered; an 11th item/target is refused.
3. **Missing hints**: with 1 item, or a target without accepted item, the card lists what is missing; completing it enables the try-it preview.
4. **Visitor** (`/lecciones/{id}`, signed out): drag items onto the text boxes (mouse; then touch emulation); select-then-activate with the keyboard; dropping an item on another target moves it; activating a filled target empties it. **Comprobar** is disabled until all targets are filled; wrong → retry; right → explanation in the activity block and arrangement locks. Reload resets.
5. **Leak check**: `GET /api/v1/lessons/{id}` has no `itemIds`, `acceptedIds` or `explanation`; linked blocks have `activityId` + `activityRole`.
6. **Deletes/moves**: delete an item → gone from accepted lists; delete a target → its entry gone; delete the group holding linked blocks → unlinked; delete the activity → blocks stay; rearrange rows/groups → links intact.
7. **Non-playable**: unlink to 1 item → the activity disappears publicly and its blocks behave as ordinary ones (inert button, typing box).
8. **Regression**: an existing `DRAG_DROP` (text and pictures) and a spec-074 `ACTIVITY` still work; a button linked to an `ACTIVITY` is not offered here and vice-versa.
