# Data Model: Course Concept

## Entity: Course (`courses`, migration `V35__courses.sql`)

| Column | Type | Notes |
|--------|------|-------|
| `id` | VARCHAR(8) PK | lowercase code: `a1`, `a2`, `b1`, `b2` (used in URLs and by the front-end to pick the built-in icon) |
| `name` | VARCHAR(40) NOT NULL | `A1`, `A2`, `B1`, `B2` |
| `display_order` | INT NOT NULL | 0–3 |

Seeded by the migration with exactly the four rows. The application has no write path to this table.

## Relationships
- **Course 1 — * Unit** *(future)*: the unit feature will add `units.course_id VARCHAR(8) NOT NULL REFERENCES courses(id)`, and the teacher UI to assign a unit to a course. Nothing is created for units now.

## Icons
Not stored in the database. Four SVG files live in `front-end/src/assets/courses/{a1,a2,b1,b2}.svg` and are mapped by course `id` in `front-end/src/lib/courses.ts`.
