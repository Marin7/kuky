# Lesson content

Lessons as files, saved to the **local** database as drafts. Run `node content/lesson.mjs` for the commands.
The format and the writing guidelines are in `.claude/skills/lesson-content/SKILL.md`.

## Moving lessons to production

1. Deploy the current back-end, so production has the lesson tables, and back up its database (`scripts/backup-postgres.sh`).
2. `node content/lesson.mjs export a1.1.1 a1.2` (lessons, or a whole unit) writes one SQL file in `content/.out/`. It never connects to production.
3. Copy the file to the server and load it: `docker compose exec -T postgres psql -U kuky -d kuky < export-….sql`. All of it is saved, or nothing.

Published pages go live at once; pages never published locally arrive as drafts. Export and load again to update a lesson: ids stay the same, so student progress is kept.
Loading stops if a page was edited in production since the last export (`--force` overwrites it). The exports are remembered in `content/.state.json`, which is not in git, so export from the same computer.
Pages that exist only in production are kept and listed, and pictures or audio replaced later in production are kept.

## Folders

- `a1/`: one file per lesson, plus `TRACKER.md` (generated; notes by hand)
- `art/`: picture kit and scenes (`node content/art/characters.mjs` redraws the characters of the face-to-face scenes for the website); `IMAGES.md` lists the picture library (generated)
- `lib/`: the format, the checks (limits come from `front-end/src/lib`) and the database access
