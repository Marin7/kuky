# Implementation Plan: Lesson Pages

**Branch**: `061-lesson-pages` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/061-lesson-pages/spec.md`

## Summary

Add **lesson pages**: an ordered list of 0–50 pages (title ≤100, description ≤300 and optional) inside each lesson. Visitors open a lesson at `/lecciones/{lessonId}?pagina=N` and step through its pages (position indicator, previous/next, jump-to-page); each page has its own address so reload and back/forward work. The teacher manages pages from the existing **Lecciones** admin tab: a "Páginas" action on each lesson opens a pages editor to create (appended), edit and delete pages. The unit page links each lesson card to the lesson view.

Approach: one Flyway migration (`lesson_pages`, `ON DELETE CASCADE` from `lessons`), page code added inside the existing `lessons` back-end package (it is a child of a lesson, same lifecycle), one public read endpoint that returns the lesson plus all its pages in one response (≤50 small rows, so client-side navigation is instant and the 0-pages / out-of-range cases are handled in the UI), admin endpoints under the already-protected `/api/v1/admin/**`, a lesson-row lock for every page mutation, and a new public route plus a pages dialog on the front-end.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: Spring Boot 3.5, Spring Security, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Start/Router, Tailwind 4, Shadcn UI, react-i18next

**Storage**: PostgreSQL 18 — new table `lesson_pages` (migration `V38__lesson_pages.sql`)

**Testing**: JUnit integration test `LessonPageIntegrationTest` (CI against Postgres, skipped locally per CLAUDE.md); manual browser verification of the public lesson view and the admin pages editor (constitution workflow rule)

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: A lesson with 50 pages loads in < 2 s (SC-004) — one indexed query ordered by `display_order`; page navigation makes no further requests.

**Constraints**: Max 50 pages per lesson enforced server-side under a row lock (FR-014, SC-007); admin-only writes via existing `/api/v1/admin/**` ADMIN rule (FR-016); public read is unauthenticated (FR-007); every page has its own address (FR-004a).

**Scale/Scope**: Tens of lessons with up to 50 pages each, one teacher editor.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One table; no reorder, no draft state, no per-page uniqueness; one public endpoint returning the whole lesson. Position/lock/compact patterns copied from lessons and units. |
| II. Component-Driven UI | Pass. New `LessonPagesDialog` and lesson route built from Shadcn primitives; no raw DOM manipulation. |
| III. Evolution-Ready Architecture | Pass. Fetching lives in `front-end/src/lib/lessonPages.ts`, never inside components. Pages have stable UUIDs for later richer content. |
| Development Workflow | Public lesson view and admin pages editor will be verified in a running browser before completion. |

No violations; Complexity Tracking not needed.

## Project Structure

### Documentation (this feature)

```text
specs/061-lesson-pages/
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
├── src/main/resources/db/migration/V38__lesson_pages.sql          (new)
├── src/main/java/com/kuky/backend/
│   ├── lessons/
│   │   ├── controller/{LessonPageAdminController, LessonViewController}.java   (new)
│   │   ├── dto/{LessonViewResponse, LessonPageResponse, LessonPageAdminResponse,
│   │   │        LessonPageRequest}.java                                         (new)
│   │   ├── exception/{LessonPageNotFoundException, LessonPageLimitException}.java (new)
│   │   ├── model/LessonPage.java                                               (new)
│   │   ├── repository/{LessonPageRepository}.java                              (new)
│   │   │   └── LessonRepository.java                                (+ lockLesson)
│   │   └── service/LessonPageService.java                                      (new)
│   └── config/{SecurityConfig, GlobalExceptionHandler}.java   (+public GET /api/v1/lessons/*, +2 handlers)
└── src/test/java/com/kuky/backend/lessons/LessonPageIntegrationTest.java (new)

front-end/src/
├── lib/lessonPages.ts                                            (new: public + admin API calls, types, limits)
├── components/admin/lessons/LessonPagesDialog.tsx                (new)
├── components/admin/lessons/LessonsTab.tsx                       (+ "Páginas" action per lesson)
├── routes/lecciones.$lessonId.tsx                                (new public route, ?pagina=N)
├── routes/unidades.$unitId.tsx                                   (lesson cards link to the lesson)
└── i18n/locales/{es,en,ro}.ts                                    (new strings)
```

**Structure Decision**: Existing web-application layout. Pages live inside the `lessons` package (not a new top-level package) because they are meaningless without a lesson and share its lifecycle; `lessons` already depends on `units`/`courses` for breadcrumb data, and the new view endpoint reuses that. `ON DELETE CASCADE` covers lesson deletion; moving a lesson only changes `lessons.unit_id`, so pages are untouched.

## Complexity Tracking

None.
