# Implementation Plan: Course Concept

**Branch**: `058-course-concept` | **Date**: 2026-12-05 (revised) | **Spec**: [spec.md](spec.md)

## Summary

Four fixed, read-only courses (A1, A2, B1, B2) shown publicly: a landing section, `/cursos`, `/cursos/{id}`, and icons next to the header logo. Names/order come from a seeded `courses` table through a public read API; the icons are four hardcoded SVGs in the front-end keyed by course id. No admin UI or write endpoints — the teacher's future action is assigning units, delivered with the unit feature.

*Revision note*: the first iteration had teacher-managed courses with uploaded icons (admin tab, multipart endpoints, `images` reuse). That was dropped; the unreleased `V35` was rewritten in place.

## Technical Context

Java 21 / Spring Boot 3.5 (plain JDBC, Flyway 11, PostgreSQL 18); React 19 + TanStack Start/Router, Tailwind 4, i18next. Tests: Spring integration tests (CI only) plus front-end lint/build and browser verification.

## Constitution Check

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | PASS — one tiny seeded table, read-only API, static SVG icons; no uploads, no admin code. |
| II. Component-Driven UI | PASS — `CourseIcon`, `CoursesGrid`, `CoursesSection`, `CourseHeaderStrip`. |
| III. Evolution-Ready | PASS — fetching isolated in `lib/courses.ts`; `courses(id)` is ready to be referenced by units. |

## Project Structure

```text
back-end/src/main/
├── resources/db/migration/V35__courses.sql        # table + 4 seed rows
└── java/com/kuky/backend/courses/{controller,dto,exception,model,repository,service}
back-end/src/main/java/.../config/{SecurityConfig,GlobalExceptionHandler}.java
back-end/src/test/java/com/kuky/backend/courses/CourseIntegrationTest.java

front-end/src/
├── assets/courses/{a1,a2,b1,b2}.svg
├── lib/courses.ts
├── components/courses/{CourseIcon,CoursesGrid,CoursesSection,CourseHeaderStrip}.tsx
├── components/SiteHeader.tsx  routes/index.tsx  routes/cursos.tsx  routes/cursos_.$courseId.tsx
└── routes/sitemap[.]xml.ts, i18n/locales/{es,en,ro}.ts
```

## Key Decisions

1. **Keep a `courses` table** (not purely static): the future `units.course_id` needs something to reference, and the API stays the source of truth for names/order.
2. **Icons in the front-end**, mapped by id; a course id without an icon simply renders no icon.
3. **No write path**: no controller maps anything but `GET` under `/api/v1/courses`; `SecurityConfig` opens only `GET`.
4. **Header strip** is hidden below `lg`; the mobile menu lists course names. Failures render nothing.
