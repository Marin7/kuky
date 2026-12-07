# Implementation Plan: University Exam Registration Zone

**Branch**: `083-exam-registration` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/058-exam-registration/spec.md`

## Summary

Add a self-contained exam-registration zone for Paula's university students. They have no accounts. On the hidden page `/examenes` they see upcoming exam slots with seats left and register with first name, last name and email. One email may hold one upcoming seat. They get a Spanish confirmation email with a personal management link (`/examenes/gestionar/{token}`) from which they can cancel or move to another slot. Paula manages slots and registrations in a new **Exámenes** admin tab: create/edit/delete slots, list/add/remove registrations, export CSV. Data is purged 90 days after each exam.

Technical approach: a new top-level back-end package `exams` (two tables, a public controller under `/api/v1/exams/**` with `permitAll()`, an admin controller under the existing `/api/v1/admin/**` matcher, an email service, and a daily purge job). Capacity is enforced with a row lock on the slot (`SELECT … FOR UPDATE`) inside the registration transaction. The one-seat-per-email rule is serialized by a transaction-scoped Postgres advisory lock on the normalized email. Front-end adds two public routes, an `exams.ts` client module, and an admin tab. Nothing touches users, roles, bookings, availability or notifications.

## Technical Context

**Language/Version**: Java 21 (back-end), TypeScript 5 strict (front-end)

**Primary Dependencies**: Spring Boot 3.5 (Web, Security, JDBC `NamedParameterJdbcTemplate`, Mail, `@Scheduled`), Flyway 11; React 19, TanStack Start/Router, TailwindCSS 4, Shadcn UI, i18next

**Storage**: PostgreSQL 18, new migration `V33_1__exam_registration.sql` (tables `exam_slots`, `exam_registrations`)

**Testing**: JUnit 5 + Spring Boot integration tests extending `AbstractIntegrationTest` (run in CI against throwaway Postgres; skipped locally); front-end verified in the browser (constitution)

**Target Platform**: Linux server (back-end), SSR web app, desktop and phone browsers

**Project Type**: Web application (front-end + back-end)

**Performance Goals**: Trivial load (one university class, tens to low hundreds of registrations per session). SC-002: 50 concurrent submissions for 30 seats yield exactly 30 successes.

**Constraints**: No personal data of other registrants in any public response (FR-004). Emails sent only after commit, failures swallowed and logged (FR-007). Times shown in Europe/Bucharest (FR-025). Spanish only (FR-026). No coupling to accounts/bookings (FR-023/024).

**Scale/Scope**: About 2 tables, 5 public + 8 admin endpoints, 1 scheduled job, 2 public routes, 1 admin tab.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | ✅ Plain tables and JDBC like the rest of the app. No new libraries: rate limiting copies the existing in-memory `LoginRateLimiter` pattern, emails reuse `JavaMailSender` plain text, and the purge reuses `@Scheduled` (already enabled). No "exam session" grouping, since the clarification chose a single flat slot list. |
| II. Component-Driven UI | ✅ New named components (`ExamSlotList`, `ExamRegistrationForm`, `ExamManageView`, `ExamsTab`, `ExamSlotDialog`, `ExamRegistrationsPanel`) using Shadcn primitives; routes stay thin. |
| III. Evolution-Ready Architecture | ✅ All fetching lives in `front-end/src/lib/exams.ts`; components never call `fetch` directly. |
| Workflow: browser verification | ✅ quickstart.md lists the browser checks for both public pages and the admin tab. |
| Workflow: no dead code | ✅ No legacy paths are introduced. |

Result: **PASS**, with no violations. Re-checked after Phase 1 design: still PASS. The advisory lock and row lock are the minimal correct mechanisms for FR-008/FR-010, not added abstraction.

## Project Structure

### Documentation (this feature)

```text
specs/058-exam-registration/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── exams-api.md     # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
back-end/src/main/java/com/kuky/backend/
├── exams/                                   # NEW top-level package (like testimonials/)
│   ├── controller/ExamPublicController.java     # /api/v1/exams/**        (permitAll)
│   ├── controller/ExamAdminController.java      # /api/v1/admin/exams/**  (ADMIN)
│   ├── dto/…                                    # request/response records
│   ├── exception/…                              # ExamSlotFull, ExamEmailAlreadyRegistered, …
│   ├── model/ExamSlot.java, ExamRegistration.java, RegistrationSource.java
│   ├── repository/ExamSlotRepository.java, ExamRegistrationRepository.java
│   ├── service/ExamRegistrationService.java     # register / move / cancel (public + admin add/remove)
│   ├── service/ExamSlotAdminService.java        # slot CRUD, listing, CSV
│   ├── service/ExamEmailService.java            # Spanish plain-text emails, afterCommit, swallow failures
│   ├── service/ExamRegistrationRateLimiter.java # 10 / hour / IP (copy of LoginRateLimiter pattern)
│   └── service/ExamPurgeScheduler.java          # daily purge, 90 days after slot date
├── config/SecurityConfig.java                   # + permitAll for /api/v1/exams/**
├── config/GlobalExceptionHandler.java           # + new exam error codes
└── auth/…                                       # extract getClientIp → shared config/ClientIp helper
back-end/src/main/resources/db/migration/V33_1__exam_registration.sql
back-end/src/test/java/com/kuky/backend/exams/…  # integration tests (concurrency, privacy, purge)

front-end/src/
├── lib/exams.ts                                 # API client + types
├── routes/examenes.tsx                          # public slot list + registration (noindex)
├── routes/examenes_.gestionar.$token.tsx        # personal management page (noindex)
├── routes/robots[.]txt.ts                       # + Disallow: /examenes
├── components/exams/ExamSlotList.tsx, ExamRegistrationForm.tsx, ExamManageView.tsx
├── components/admin/exams/ExamsTab.tsx, ExamSlotDialog.tsx, ExamRegistrationsPanel.tsx
├── components/admin/AdminPanel.tsx              # + "Exámenes" tab
└── i18n/locales/{es,ro,en}.ts                   # + exams.* keys (Spanish copy; see research R9)
```

**Structure Decision**: The existing web-application layout (`back-end/` + `front-end/`). The back-end feature lives in its own top-level `exams` package, the same reasoning as `testimonials` (public reads, not a learning or scheduling concern), and enforces the separation required by FR-023.

## Complexity Tracking

No constitution violations to justify.
