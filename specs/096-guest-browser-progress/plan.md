# Implementation Plan: Guest Course Progress Stored in the Browser

**Branch**: `096-guest-browser-progress` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/096-guest-browser-progress/spec.md`

## Summary

Signed-out visitors get the spec-078 progress experience (Comprobar → Continuar gating, "Completada", page checks, course outline, course/unit bars) with completions kept in one `localStorage` key (`kuky.progress.v1`). Counts are derived in the browser from a new **public, structure-only course outline** (`GET /api/v1/courses/{id}/outline`). When the visitor is signed in, stored completions are carried into the account silently with one **own-account bulk upload** (`PUT /api/v1/me/progress/pages`, idempotent, insert-only, ≤ 1,000 ids), then removed locally; failures keep the copy for the next signed-in load. The three routes stop branching on `useSignedIn()` and use one progress source (`useProgressSource` + `useCourseProgress`/`useUnitProgress`/`useLessonProgress`) that serves server progress when signed in and derived guest progress when signed out. No migration.

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5) back-end; TypeScript 5 strict, React 19 front-end

**Primary Dependencies**: Spring Web/Security, `NamedParameterJdbcTemplate`, Jakarta Bean Validation; TanStack Start/Router, react-i18next, Tailwind/Shadcn — no new dependency

**Storage**: PostgreSQL 18 (existing `lesson_page_completions`, unchanged); browser `localStorage` (new key)

**Testing**: `./gradlew test` (`ProgressIntegrationTest`, real `kuky_test` DB); front-end has no unit-test runner — `npm run lint`, `npm run build` and browser verification (constitution)

**Target Platform**: Linux server + modern browsers (incl. Safari private mode, where storage may throw)

**Project Type**: web application (`back-end/` + `front-end/`)

**Performance Goals**: guest course/unit/lesson views ready within ~1 s like signed-in ones (SC-006): one outline request per route mount, O(pages) derivation

**Constraints**: storage only touched in `useEffect`/handlers (SSR); never throw from storage access; nothing shown before auth state is known; signed-in behaviour unchanged (FR-018); bulk ≤ 1,000 ids

**Scale/Scope**: four courses, at most a few hundred published pages each; 2 endpoints, ~4 new front-end modules, 3 routes and `/cuenta` touched, 3 locale files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | ✅ No migration, no new dependency, no context provider, no cross-tab listener (R9). One storage key, two small endpoints reusing existing query patterns. |
| II. Component-Driven UI | ✅ Existing progress components reused as-is; one new named component (`GuestProgressNote`). |
| III. Evolution-Ready Architecture | ✅ All data access stays in `lib/` modules (`progress.ts`, `guestProgressStore.ts`, `guestProgressSync.ts`, `guestProgress.ts`) and hooks (`useProgressSource.ts`); routes only consume hooks. |
| Workflow: browser verification | ✅ Planned in [quickstart.md](quickstart.md) (manual scenarios 1–8). |

**Post-design re-check**: still passes — the design added no layer beyond the hook module the spec itself asked for (FR-017).

## Project Structure

### Documentation (this feature)

```text
specs/096-guest-browser-progress/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
back-end/src/main/java/com/kuky/backend/progress/
├── controller/ProgressController.java          # + PUT /pages (bulk)
├── controller/PublicCourseOutlineController.java   # NEW: GET /api/v1/courses/{id}/outline
├── dto/BulkCompletionRequest.java               # NEW: {pageIds} @NotNull @Size(max=1000)
├── dto/BulkCompletionResponse.java              # NEW: {recorded}
├── dto/PublicCourseOutlineResponse.java         # NEW: structure-only outline
├── repository/ProgressRepository.java           # + markCompletedBulk, publishedOutline
└── service/ProgressService.java                 # + markCompletedBulk, publicCourseOutline
back-end/src/test/java/com/kuky/backend/progress/ProgressIntegrationTest.java   # + tests

front-end/src/
├── lib/progress.ts                 # + getPublicCourseOutline, markPagesCompleted, PublicCourseOutline types
├── lib/guestProgressStore.ts       # NEW: localStorage read/add/remove/probe (never throws)
├── lib/guestProgress.ts            # NEW: pure derivations (outline, course, unit, lesson)
├── lib/guestProgressSync.ts        # NEW: carryOverGuestProgress (de-duplicated, keeps copy on failure)
├── lib/useProgressSource.ts        # NEW: mode + useCourseProgress / useUnitProgress / useLessonProgress
├── components/lessons/GuestProgressNote.tsx   # NEW
├── routes/lecciones.$lessonId.tsx  # uses useLessonProgress; tracked branch for account|guest
├── routes/unidades.$unitId.tsx     # uses useUnitProgress
├── routes/cursos_.$courseId.tsx    # uses useCourseProgress
├── routes/cuenta.tsx               # fire-and-forget carryOverGuestProgress after sign-in/registration
└── i18n/locales/{es,en,ro}.ts      # + lessonView.guestProgressNote
```

**Structure Decision**: existing web-app layout. Back-end work stays in the spec-078 `progress` package (the public outline controller lives there because it shares the outline query rules, R1). Front-end keeps API calls in `lib/progress.ts` and adds guest storage, derivation and sync as separate `lib/` modules so the routes only see one hook API.

## Design Notes

- **Mode** (`useProgressSource`): `unknown` → `account` | `guest` | `off` (data-model). On entering signed-in it awaits `carryOverGuestProgress()` before reporting `account`, so first reads include uploaded pages (US3-7). See research R5, R7.
- **Lesson route**: today's `signedIn === "signedIn"` branch becomes `tracked` (`account` | `guest`); `signedOut` branch becomes `off`; `PageCheckProvider enabled` follows `mode !== "off"`. Guest `markCompleted` never rejects (R8). `GuestProgressNote` inside the bottom bar for guests; `SignInToSaveNote` unchanged for `off`.
- **Guest outline**: fetched once per course per route mount; re-derived after `markCompleted` from the updated store, so the outline and page checks update immediately (FR-003).
- **Empty units/lessons**: derivations take the route's own id lists and fill `{0,0}` (R6).
- **Carry-over**: sorted newest-first, first 1,000 sent, removes exactly the ids read (R7). Silent (clarification).
- **Docs**: add a **Guest progress** note to `CLAUDE.md` Key implementation notes and update the `/lecciones`, `/cursos/{id}`, `/unidades/{id}` rows during implementation.

## Complexity Tracking

No constitution violations.
