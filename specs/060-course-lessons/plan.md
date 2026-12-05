# Implementation Plan: Unit Lessons

**Branch**: `060-course-lessons` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/060-course-lessons/spec.md`

## Summary

Add **Lessons** as an ordered child of **units** (a lesson's course is its unit's course). The teacher gets a new **Lecciones** tab in the control panel to create, edit, reorder, move between units (any course), and hard-delete lessons (title + description, both required). Each unit gets a public lessons page at `/unidades/{unitId}`, linked from the unit cards on the course page. A unit that still has lessons cannot be deleted. Lessons get a stable UUID so slides (next feature) can reference them.

Approach: one Flyway migration (`lessons` table), a new top-level `lessons` back-end package mirroring the `units` conventions (plain JDBC, controller → service → repository), admin endpoints under the already-protected `/api/v1/admin/**`, one new public read endpoint, a small delete guard in `UnitService`, and a new admin tab plus a public unit page on the front-end.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: Spring Boot 3.5, Spring Security, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Start/Router, Tailwind 4, Shadcn UI, react-i18next

**Storage**: PostgreSQL 18 — new table `lessons` (migration `V37__lessons.sql`)

**Testing**: JUnit integration test `LessonIntegrationTest` plus a unit-delete-guard case in `UnitIntegrationTest` (run in CI against Postgres, skipped locally per CLAUDE.md); manual browser verification of the admin tab and the public unit page (constitution workflow rule)

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: A unit with 50 lessons loads in < 2 s (SC-004) — one indexed query ordered by `display_order`

**Constraints**: Courses stay fixed (FR-016); admin-only writes via existing `/api/v1/admin/**` ADMIN rule (FR-012); public read is unauthenticated

**Scale/Scope**: 4 courses, tens of units, tens of lessons per unit, one teacher editor

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One table, one package; reorder/move/lock patterns copied from units. No soft delete, no draft state. |
| II. Component-Driven UI | Pass. New `LessonsTab` and a unit page built from Shadcn primitives; no raw DOM manipulation. |
| III. Evolution-Ready Architecture | Pass. Fetching lives in `front-end/src/lib/lessons.ts`, never inside components. Lesson has a stable UUID for future slides. |
| Development Workflow | Admin tab and public unit page will be verified in a running browser before completion. |

No violations; Complexity Tracking not needed.

## Project Structure

### Documentation (this feature)

```text
specs/060-course-lessons/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
back-end/
├── src/main/resources/db/migration/V37__lessons.sql              (new)
├── src/main/java/com/kuky/backend/
│   ├── lessons/                                                  (new package)
│   │   ├── controller/{LessonAdminController, UnitLessonsController}.java
│   │   ├── dto/{LessonResponse, LessonAdminResponse, UnitLessonsResponse, CreateLessonRequest,
│   │   │        UpdateLessonRequest, MoveLessonRequest, ReorderLessonsRequest}.java
│   │   ├── exception/{LessonNotFoundException, DuplicateLessonTitleException}.java
│   │   ├── model/Lesson.java
│   │   ├── repository/LessonRepository.java
│   │   └── service/LessonService.java
│   ├── units/{exception/UnitHasLessonsException, repository/UnitRepository, service/UnitService}.java
│   │                                                             (delete guard, lockUnit)
│   ├── config/{SecurityConfig, GlobalExceptionHandler}.java      (+public GET /api/v1/units/**, +3 handlers)
└── src/test/java/com/kuky/backend/lessons/LessonIntegrationTest.java (new)
                      units/UnitIntegrationTest.java              (delete-guard case)

front-end/src/
├── lib/lessons.ts                                                (new: admin + public API calls, types)
├── components/admin/lessons/LessonsTab.tsx                       (new)
├── components/admin/AdminPanel.tsx                               (+ "lessons" tab)
├── routes/unidades.$unitId.tsx                                   (new public page)
├── routes/cursos_.$courseId.tsx                                  (unit cards link to the unit page)
└── i18n/locales/{es,en,ro}.ts                                    (new strings)
```

**Structure Decision**: Existing web-application layout. `lessons` is a top-level package (like `units`) because it will grow slides. It depends on `units`/`courses` repositories for existence and breadcrumb data; `units` does **not** depend on `lessons` — the delete guard relies on the `ON DELETE RESTRICT` foreign key and maps the violation to a friendly error, so there is no package cycle.

## Complexity Tracking

None.
