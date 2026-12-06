# Quickstart: validating linked activity answers

Prereqs: Postgres + Mailpit per CLAUDE.md; back-end `./gradlew bootRun --args='--spring.profiles.active=local'`, front-end `npm run dev`; sign in as the teacher.

1. **Tests**: `./gradlew test` (unit: `ActivityContentTest`, `PageLayoutTest`; integration tests run in CI).
2. **Link flow**: in `/panel/paginas/{pageId}`, add 3 buttons (one inside a group), then **Añadir actividad**; pick the 3 buttons, mark one correct. Buttons show "Respuesta de una actividad" and the activity's name; a button linked elsewhere is not offered; a 5th is refused.
3. **Visitor**: open `/lecciones/{id}` signed out. Click a wrong then the right button (including the one in the group): feedback/explanation appear in the activity block, clicked buttons show their state, answers lock. Reload resets.
4. **Leak check**: inspect `GET /api/v1/lessons/{id}`: no `answerIds`, `correctButtonId`, `explanation`; linked buttons have `activityId`.
5. **Deletes**: delete the correct button → correct answer reset; delete the activity → buttons remain; delete the group → its linked buttons leave the activity.
6. **Migration**: on a DB with V50 activities, run the back-end; each former child is a top-level button after its activity, same order/correct answer; public behaviour identical.
7. **Non-playable**: unlink to 1 answer → the activity disappears publicly, its button is inert.
