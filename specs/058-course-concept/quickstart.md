# Quickstart: Validating Courses

## Prerequisites
Local setup per `CLAUDE.md`. Start the back-end (`./gradlew bootRun --args='--spring.profiles.active=local'`, applies `V35` which seeds the four courses) and the front-end (`npm run dev`).

## Scenarios
1. **Public display** — signed out, open `/`: the "Nuestros cursos" section shows A1, A2, B1, B2 with their icons; `/cursos` shows the same; on a wide screen the four icons sit next to the main logo.
2. **Same for everyone** — repeat as a plain user and as a student: identical.
3. **Detail** — click A2 anywhere → `/cursos/a2` shows name, icon and the empty-units message. `/cursos/zz` → friendly not-found.
4. **Mobile** — narrow the window: header icons are hidden, the menu lists A1–B2 under "Cursos".
5. **No editing** — as the teacher, `/panel` has no courses tab. `curl -i -X POST http://localhost:8081/api/v1/courses` and `DELETE .../courses/a1` are rejected (4xx); `GET /api/v1/courses` returns the four courses without cookies.

## Automated checks
`./gradlew test` (integration tests run in CI): fixed list in order, detail + 404, no write path. `npm run lint && npm run build` in `front-end/`.
