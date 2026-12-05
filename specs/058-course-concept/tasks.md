# Tasks: Course Concept (revised — fixed courses, built-in icons)

Format: `- [X] ID [P] [Story] Description with file path`. Back-end `BE/` = `back-end/src/main/java/com/kuky/backend/`, front-end `FE/` = `front-end/src/`.

## Phase 1: Setup / Foundational
- [X] T001 `back-end/src/main/resources/db/migration/V35__courses.sql`: `courses(id VARCHAR(8) PK, name, display_order)` seeded with a1/a2/b1/b2
- [X] T002 [P] `BE/courses/model/Course.java` (record), `BE/courses/exception/CourseNotFoundException.java`, map `COURSE_NOT_FOUND` → 404 in `BE/config/GlobalExceptionHandler.java`
- [X] T003 `BE/courses/repository/CourseRepository.java` (read-only) and `BE/courses/service/CourseService.java` (list, detail with empty units)
- [X] T004 [P] `FE/lib/courses.ts` (public API client + icon map by id) and i18n keys in `FE/i18n/locales/{es,en,ro}.ts`

## Phase 2: US1 — Everyone sees the courses (P1) 🎯 MVP
- [X] T005 [US1] `BE/courses/controller/CourseController.java` (`GET /api/v1/courses`, `/{id}`) and public `GET` matcher in `BE/config/SecurityConfig.java`
- [X] T006 [P] [US1] Hardcoded icons `FE/assets/courses/{a1,a2,b1,b2}.svg` and `FE/components/courses/CourseIcon.tsx`
- [X] T007 [P] [US1] `CoursesGrid.tsx`, `CoursesSection.tsx` (landing, in `FE/routes/index.tsx`)
- [X] T008 [P] [US1] Routes `FE/routes/cursos.tsx` and `FE/routes/cursos_.$courseId.tsx` (empty-units and not-found states)
- [X] T009 [US1] `CourseHeaderStrip.tsx` in `FE/components/SiteHeader.tsx` + course names in the mobile menu
- [X] T010 [P] [US1] `/cursos` in `FE/routes/sitemap[.]xml.ts`
- [X] T011 [US1] Integration test `back-end/src/test/java/com/kuky/backend/courses/CourseIntegrationTest.java`: public list/detail/404 without auth
- [X] T012 [US1] Browser verification: `/cursos` grid and header icons render with the four icons, API returns the four courses

## Phase 3: US2 — Courses cannot be altered (P1)
- [X] T013 [US2] No admin tab and no write endpoints exist (removed the first iteration's admin controller, multipart upload, `CoursesTab`, admin i18n, image deletion helpers)
- [X] T014 [US2] Test that POST/DELETE on `/api/v1/courses` are rejected, even for an admin (same test class)

## Phase 4: US3 — Assign units to a course (P3, deferred)
No tasks: belongs to the future unit feature (adds `units.course_id → courses(id)` and the teacher UI).

## Phase 5: Polish
- [X] T015 [P] `CLAUDE.md` Courses note and pages table
- [X] T016 [P] `npm run lint && npm run build` and `./gradlew test` (CI-only tests run locally in a temporary schema)
