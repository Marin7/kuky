# Implementation Plan: Course Units

**Branch**: `059-course-units` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/059-course-units/spec.md`

## Summary

Add **Units** as an ordered child of the fixed four courses (A1–B2). The teacher gets a new **Unidades** tab in the control panel to create, edit, reorder, move between courses, and hard-delete units (title + description, both required). The public course page (`/cursos/{id}`), which today always shows an empty list, renders the course's units in order. Units get a stable UUID so lessons (next feature) and student progress (later) can reference them.

Approach: one Flyway migration (`units` table), a new `units` back-end package following the existing `courses`/`testimonials` conventions (plain JDBC, controller → service → repository), admin endpoints under the already-protected `/api/v1/admin/**`, the public course detail extended with units, and a new admin tab plus an updated course page on the front-end.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: Spring Boot 3.5, Spring Security, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Start/Router, Tailwind 4, Shadcn UI, react-i18next

**Storage**: PostgreSQL 18 — new table `units` (migration `V36__units.sql`)

**Testing**: JUnit integration test `UnitIntegrationTest` (runs in CI against Postgres, skipped locally per CLAUDE.md); manual browser verification of the admin tab and public course page (constitution workflow rule)

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: A course page with 30 units loads in < 2 s (SC-004) — a single indexed query ordered by `display_order`

**Constraints**: Courses stay fixed and read-only (FR-014); admin-only writes via existing `/api/v1/admin/**` ADMIN rule (FR-011); public read stays unauthenticated (clarification 1)

**Scale/Scope**: 4 courses, tens of units per course, one teacher editor

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One table, one package, no generic abstractions; reorder reuses the "ordered id list" pattern already used by testimonials. No soft delete, no draft state (spec clarifications). |
| II. Component-Driven UI | Pass. New `UnitsTab` and small named components built from Shadcn primitives; no raw DOM manipulation. |
| III. Evolution-Ready Architecture | Pass. Fetching lives in `front-end/src/lib/units.ts` / `courses.ts`, never inside components. Unit has a stable UUID id for lessons and progress. |
| Development Workflow | Admin tab and public page will be verified in a running browser before completion. |

No violations; Complexity Tracking not needed.

## Project Structure

### Documentation (this feature)

```text
specs/059-course-units/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── api.md
├── checklists/requirements.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
back-end/
├── src/main/resources/db/migration/V36__units.sql                (new)
├── src/main/java/com/kuky/backend/
│   ├── units/                                                    (new package)
│   │   ├── controller/UnitAdminController.java
│   │   ├── dto/{UnitResponse, UnitAdminResponse, CreateUnitRequest,
│   │   │        UpdateUnitRequest, MoveUnitRequest, ReorderUnitsRequest}.java
│   │   ├── exception/{UnitNotFoundException, DuplicateUnitTitleException}.java
│   │   ├── model/Unit.java
│   │   ├── repository/UnitRepository.java
│   │   └── service/UnitService.java
│   ├── courses/{dto/CourseDetailResponse, service/CourseService}.java   (units populated)
│   └── config/GlobalExceptionHandler.java                        (+2 handlers)
└── src/test/java/com/kuky/backend/units/UnitIntegrationTest.java (new)
                      courses/CourseIntegrationTest.java          (units assertions)

front-end/src/
├── lib/units.ts                                                  (new: admin API calls + types)
├── lib/courses.ts                                                (CourseDetail.units typed)
├── components/admin/units/UnitsTab.tsx                           (new)
├── components/admin/AdminPanel.tsx                               (+ "units" tab)
├── routes/cursos_.$courseId.tsx                                  (render units)
└── i18n/locales/{es,en,ro}.ts                                    (new strings)
```

**Structure Decision**: Existing web-application layout. The new back-end package is top-level `units` (not nested under `courses`) because it will grow lessons and progress; the admin endpoints live in its own controller, mirroring how other features keep admin controllers next to their service. Public reads stay in `CourseController` (via `CourseService`) so `GET /api/v1/courses/{id}` is the only public unit surface.

## Complexity Tracking

None.
