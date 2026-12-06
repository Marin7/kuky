# Implementation Plan: Course Progress Tracking

**Branch**: `078-course-progress-tracking` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/078-course-progress-tracking/spec.md`

## Summary

Record, per signed-in account, which lesson pages it has completed, and show the results. A new `lesson_page_completions` table (one row per account and page, insert-only, both FKs `ON DELETE CASCADE`) is written by an idempotent `PUT /api/v1/me/progress/pages/{pageId}` when the learner clicks the new **Continuar** button. Three own-account reads under `/api/v1/me/progress/**` (course, unit, lesson) count completions live over the current page → lesson → unit → course chain, so added, deleted and moved content is always reflected. On the front-end, **Continuar** replaces the "next page" button for signed-in users. It is gated on the page's shown activities through a small page-level completion context that the five activity views report into, and each page remounts with `key={page.id}` so its activities always start fresh. It then goes to the next page, to the next non-empty lesson (new public `nextLessonId` on the lesson view) or to the unit page. A shared `ProgressBar` shows course progress in the course page header, unit progress on the course page's unit cards and lesson progress on the unit page's lesson cards. The lesson page marks completed page numbers and shows "Completada".

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19, TanStack Start
**Primary Dependencies**: existing only: Spring Security (`@AuthenticationPrincipal`), `NamedParameterJdbcTemplate`, Flyway, Shadcn UI (`Progress`, `Button`), lucide icons; **no new dependencies**
**Storage**: PostgreSQL 18; Flyway `V57__lesson_page_completions.sql` (new table + index; no change to existing tables)
**Testing**: JUnit `ProgressIntegrationTest` (CI Postgres only, per repo convention); `./gradlew build`; `npm run build && npm run lint`; manual browser run per `quickstart.md`
**Target Platform**: Web (SSR front-end + REST back-end)
**Project Type**: Web application (`front-end/` + `back-end/`)
**Performance Goals**: one small request per screen for progress and one per **Continuar**; each read is a single grouped SQL query (SC-005)
**Constraints**: own-account only (principal, never a path user id); public endpoints and signed-out pages stay unchanged; client-only activity state (nothing about attempts stored); auth-dependent UI only after `getMe()` in `useEffect` (SSR)
**Scale/Scope**: 4 courses, at most a few hundred pages, tens of accounts; 1 migration, ~9 new back-end files and edits to ~3; ~4 new front-end files and edits to ~10

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Simplicity First | PASS: one insert-only table, counts derived live (no counters to keep in sync), reuses the `/me/**` security rule, the existing activity providers and the Shadcn `Progress`. No server-side activity proof (R6), a deliberate simplification. |
| II. Component-Driven UI | PASS: named components `ProgressBar`, `ContinueBar`, `SignInToSaveNote`, `CompletedBadge`, `PageNumberButton`, `PageCompletionProvider`; Shadcn primitives. |
| III. Evolution-Ready Architecture | PASS: every progress call lives in `lib/progress.ts`; route components only call it. |
| Workflow: verify UI in a browser | Planned in `quickstart.md` (15 scenarios). |
| Workflow: dead code | The old "next" button stays only for signed-out visitors; nothing is left commented out. |

No violations; Complexity Tracking not needed. **Post-design re-check**: still PASS. The design added one public field (`nextLessonId`) and no new abstraction layers.

## Project Structure

### Documentation (this feature)

```text
specs/078-course-progress-tracking/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── checklists/requirements.md
```

### Source Code (touch list)

```text
back-end/src/main/
├── resources/db/migration/V57__lesson_page_completions.sql          # new: table, PK, index
└── java/com/kuky/backend/
    ├── progress/                                                    # new top-level package
    │   ├── controller/ProgressController.java                       # PUT pages/{id}; GET courses/{id}, units/{id}, lessons/{id}
    │   ├── service/ProgressService.java                             # resolves user from email; 404s via existing repos/exceptions
    │   ├── repository/ProgressRepository.java                       # insert ON CONFLICT DO NOTHING + read back; 3 grouped count queries
    │   └── dto/{PageCompletionResponse, CourseProgressResponse, UnitProgressResponse, LessonProgressResponse}.java
    └── lessons/
        ├── dto/LessonViewResponse.java                              # LessonInfo + nextLessonId
        ├── repository/LessonRepository.java                         # findNextNonEmptyLessonId(unitId, displayOrder)
        └── service/LessonPageService.java                           # fill nextLessonId in getLessonView
back-end/src/test/java/com/kuky/backend/progress/ProgressIntegrationTest.java   # new

front-end/src/
├── lib/progress.ts                                                  # new: types + 4 API calls (credentials: 'include')
├── lib/pageProgress.ts                                              # new: ACTIVITY_BLOCK_TYPES, requiredActivityIds(blocks)
├── lib/lessonPages.ts                                                # LessonView lesson + nextLessonId
├── components/progress/ProgressBar.tsx                              # new: bar + "X de Y páginas" + completed mark; nothing when total 0
├── components/lessons/PageCompletionContext.tsx                     # new: provider, useReportActivityDone, useActivitiesDone
├── components/lessons/ContinueBar.tsx                               # new: Continuar, reason text, save error/expired messages
├── components/lessons/SignInToSaveNote.tsx                          # new: signed-out note linking to /cuenta
├── components/lessons/CompletedBadge.tsx                            # new: check icon + "Completada"
├── components/lessons/PageNumberButton.tsx                          # new: page-number button (active style + completed check)
├── components/lessons/{ActivityBlockView, FillAnswerBlockView, MultiBlankBlockView,
│                       MatchingBlockView, LinkedDragDropBlockView}.tsx   # report done (correct / revealed)
├── routes/lecciones.$lessonId.tsx                                   # getMe in effect; load lesson progress; key={page.id};
│                                                                    #   ContinueBar for signed-in, sign-in note for signed-out;
│                                                                    #   page-number marks; "Completada" mark; next-target navigation
├── routes/unidades.$unitId.tsx                                      # lesson-card progress (signed-in)
├── routes/cursos_.$courseId.tsx                                     # header course progress + unit-card progress (signed-in)
└── i18n/locales/{es,en,ro}.ts                                       # progress.* and lessonView.continue* strings
CLAUDE.md                                                            # document the feature (during implementation)
```

**Structure Decision**: Existing web-app layout. Progress gets its own top-level `progress` package (like `preferences`: own-account data under `/me/**`), because it spans courses, units and lessons and doesn't belong to any one of them. The only change to `lessons` is the public `nextLessonId`.

## Key design points

1. **Write path** (R2, R6): `PUT …/pages/{id}` → 404 if the page is unknown → `INSERT … ON CONFLICT DO NOTHING` → return the stored `completedAt`. The server does not prove activity completion; that state is client-only by design.
2. **Read paths** (R5): one grouped `LEFT JOIN` query per screen. Every unit or lesson is listed, including empty ones, and totals come from the live hierarchy.
3. **Navigation** (R7): `nextLessonId` skips lessons with no pages; when it is `null`, **Continuar** goes to the unit page.
4. **Gating** (R8): `requiredActivityIds(page.blocks)` lists the shown top-level activities. Activity views report `done` (correct, or revealed for FILL_ANSWER/MATCHING). The page subtree has `key={page.id}`, so activities start fresh on every visit, and gating applies again on completed pages too (clarification Q5).
5. **Signed-out** (R9, FR-010/022): today's UI plus one sign-in note on lesson pages; no progress calls are made.
6. **Failures**: 401 → session-expired message; other errors → retry message. The completed mark appears only after a 200.

## Complexity Tracking

None.
