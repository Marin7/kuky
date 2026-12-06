# Implementation Plan: Theory Lessons

**Branch**: `073-theory-lessons` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/073-theory-lessons/spec.md`

## Summary

Add a lesson **kind** (`REGULAR` | `THEORY`), chosen when the teacher creates a lesson and immutable afterwards. A theory lesson gets its single page auto-created, refuses page create/delete, and only accepts reading blocks (`TEXT`, `IMAGE`, `GROUP` containing only `TEXT`/`IMAGE`). The public lesson route renders a theory lesson as one scrollable page with no page navigation; the unit page shows a "Teoría" badge. Implemented as one new column on `lessons`, a few guards in existing services, and small front-end conditionals — no new table, endpoint or dependency.

## Technical Context

**Language/Version**: Java 21 / Spring Boot 3.5 (back-end); TypeScript 5 strict, React 19, TanStack Start (front-end)

**Primary Dependencies**: existing only (plain JDBC, Flyway 11, Tiptap, `@dnd-kit/core`); nothing added

**Storage**: PostgreSQL 18; migration `V50__lesson_kind.sql` adds `lessons.kind`

**Testing**: JUnit integration tests in `back-end/src/test/.../lessons` (run in CI against Postgres), a pure unit test for the allowed-block rule, manual browser verification of the builder and public page

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: web application (`front-end/` + `back-end/`)

**Performance Goals**: public lesson response for a 100-block page stays a single request, as today

**Constraints**: regular lessons behave identically; public JSON of regular lessons only gains `kind`; per-page limit stays 100

**Scale/Scope**: one lesson per theory topic; ≤ 100 blocks on its single page

## Constitution Check

*Version 1.0.0.*

| Gate | Result |
|------|--------|
| I. Simplicity First | Pass — one column + guards; no new table/pattern. Single page reuses existing pages/blocks rather than a new "theory content" model. |
| II. Component-Driven UI | Pass — changes are props/conditionals on existing components (`LessonsTab`, `LessonPagesDialog`, `PageContentEditor`, lesson route), plus a small `LessonKindBadge` component. |
| III. Evolution-Ready | Pass — data access stays in `lib/lessons.ts` / `lib/lessonPages.ts`. |
| Workflow: verify in browser | Planned in [quickstart.md](quickstart.md). |

Re-check after design: still passes, no Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/073-theory-lessons/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code (touched paths)

```text
back-end/src/main/
├── resources/db/migration/V50__lesson_kind.sql          # new column + CHECK
└── java/com/kuky/backend/lessons/
    ├── model/{Lesson,LessonKind}.java                   # kind field / enum
    ├── dto/{CreateLessonRequest,LessonAdminResponse,LessonResponse,
    │        LessonViewResponse,LessonPageAdminResponse}.java   # kind exposed
    ├── repository/LessonRepository.java                 # insert + map kind
    ├── service/LessonService.java                       # create theory + its page
    ├── service/LessonPageService.java                   # refuse create/delete on THEORY
    ├── service/PageBlockService.java                    # refuse non-reading blocks on THEORY
    ├── service/TheoryBlocks.java                        # pure allowed-type rule
    └── exception/TheoryLessonPageException.java         # 409
back-end/src/test/java/com/kuky/backend/lessons/
    ├── TheoryBlocksTest.java
    └── TheoryLessonIntegrationTest.java

front-end/src/
├── lib/{lessons,lessonPages}.ts                         # kind types, create input
├── components/admin/lessons/{LessonsTab,LessonPagesDialog,PageContentEditor}.tsx
├── components/lessons/LessonKindBadge.tsx               # new
├── routes/{lecciones.$lessonId,unidades.$unitId}.tsx
└── i18n/locales/{es,en,ro}.ts
```

**Structure Decision**: web application layout already in place; changes stay inside the existing `lessons` back-end package and lesson front-end components.

## Complexity Tracking

No violations.
