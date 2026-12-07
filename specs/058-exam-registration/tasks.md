# Tasks: University Exam Registration Zone

**Input**: Design documents from `specs/058-exam-registration/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/exams-api.md](contracts/exams-api.md), [quickstart.md](quickstart.md)

**Tests**: Included, but limited to back-end integration tests for the guarantees the spec makes measurable: SC-002 concurrency, SC-004 privacy, SC-006 separation, and the FR-022a purge. They extend `AbstractIntegrationTest` and run in CI only. Front-end work is verified in the browser, as the constitution requires.

**Organization**: Tasks are grouped by user story. US1 = student registers and self-manages (P1), US2 = Paula manages slots (P2), US3 = Paula manages registrations (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story the task belongs to (US1, US2, US3)

## Path Conventions

- Back-end package root: `back-end/src/main/java/com/kuky/backend/exams/` (abbreviated `exams/` below)
- Back-end tests: `back-end/src/test/java/com/kuky/backend/exams/`
- Front-end: `front-end/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Schema and shared helpers.

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V33_1__exam_registration.sql` with tables `exam_slots` and `exam_registrations`, the CHECK constraints, `ON DELETE CASCADE` FK, `UNIQUE(manage_token)`, and indexes `exam_slots_starts_at_idx`, `exam_registrations_slot_idx`, `exam_registrations_email_idx`, exactly as in data-model.md
- [X] T002 [P] Make client-IP detection spoof-proof (research R4):
  - Add `server.forward-headers-strategy: native` to `back-end/src/main/resources/application.yaml`.
  - Create `back-end/src/main/java/com/kuky/backend/config/ClientIp.java` with a static `of(HttpServletRequest)` that returns `request.getRemoteAddr()`. Tomcat's `RemoteIpValve` has already resolved it from trusted proxies only.
  - Replace the private `getClientIp` in `back-end/src/main/java/com/kuky/backend/auth/controller/AuthController.java` (which trusts the client-supplied first `X-Forwarded-For` entry) with `ClientIp.of`.
  - Note in the deployment docs: the reverse proxy must append `X-Forwarded-For`; if it isn't on a private or loopback address, set `server.tomcat.remoteip.internal-proxies`.
- [X] T003 [P] Add `.requestMatchers("/api/v1/exams/**").permitAll()` next to the other `permitAll()` matchers in `back-end/src/main/java/com/kuky/backend/config/SecurityConfig.java`. Admin endpoints are already covered by the existing `/api/v1/admin/**` → `hasRole("ADMIN")` matcher.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Model, repositories, errors, time conversion, email service and API client types that every story uses.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 [P] Create records `exams/model/ExamSlot.java` (`id, startsAt, classroom, capacity, createdAt, updatedAt`), `exams/model/ExamRegistration.java` (`id, slotId, firstName, lastName, email, manageToken, source, createdAt`) and enum `exams/model/RegistrationSource.java` (`PUBLIC, ADMIN`)
- [X] T005 [P] Create exceptions in `exams/exception/`: `ExamSlotNotFoundException`, `ExamRegistrationNotFoundException`, `ExamSlotFullException`, `ExamSlotClosedException`, `ExamEmailAlreadyRegisteredException`, `ExamCapacityBelowRegistrationsException` (carries the current count), all with Spanish messages
- [X] T006 Map the T005 exceptions in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java` to the codes and statuses in contracts/exams-api.md (404 / 409, body `{"error","message"}`)
- [X] T007 [P] Create `exams/repository/ExamSlotRepository.java` (`NamedParameterJdbcTemplate`) with: `insert`, `update`, `delete`, `findById`, `lockById` (`SELECT … FOR UPDATE`), `findUpcomingWithSeatsTaken(Instant now)`, `findAllWithSeatsTaken()`, `deleteWithLocalDateOnOrBefore(LocalDate cutoff, ZoneId zone)` (returns the deleted count)
- [X] T008 [P] Create `exams/repository/ExamRegistrationRepository.java` with: `insert`, `countBySlot`, `findByToken`, `findById`, `findBySlotOrderedByName` (lower(last_name), lower(first_name)), `existsUpcomingForEmail(String email, Instant now)` (joins `exam_slots`), `updateSlot(id, newSlotId)`, `deleteById`, `findBySlot` (for bulk emails), and `lockEmail(String email)` running `SELECT pg_advisory_xact_lock(hashtextextended('exam-email:' || :email, 0))` (research R2)
- [X] T009 [P] Create `exams/service/ExamTimes.java`: converts `LocalDate` + `LocalTime` ↔ `Instant` using `SchedulingProperties.getScheduling().getTeacherTimezone()` (Europe/Bucharest), and formats Spanish display strings for emails (e.g. "lunes, 20 de enero de 2027, 09:00 (hora de Rumanía)")
- [X] T010 Create (after T009, whose Spanish date formatting it uses) `exams/service/ExamEmailService.java` following the `TestimonialEmailService` pattern (`app.mail.enabled` gate, `SimpleMailMessage`, log-and-swallow per recipient). It sends the four Spanish templates from contracts/exams-api.md (confirmation, slot changed, slot cancelled, registration cancelled). The management link is `${app.frontend.base-url}/examenes/gestionar/{token}`. Each public method must be invoked only after commit: add a helper `afterCommit(Runnable)` using `TransactionSynchronizationManager.registerSynchronization` that runs immediately when no transaction is active.
- [X] T011 [P] Create `exams/service/ExamRegistrationRateLimiter.java`, a sliding window per IP modelled on `LoginRateLimiter`, with these changes:
  - The limit comes from `app.exams.rate-limit.max-attempts` (default 10) and `app.exams.rate-limit.window` (default `PT1H`); add both to `back-end/src/main/resources/application.yaml`.
  - Remove an IP's entry from the map once its window is empty, so memory stays bounded.
  - Add a public `reset()` that clears all state, for tests.
  - Over the limit, throw the existing `com.kuky.backend.auth.exception.RateLimitException` with the message "Demasiados intentos. Inténtalo más tarde."
- [X] T012 Create shared seat logic in `exams/service/ExamRegistrationService.java`:
  - **Input validation:** trim names (1–100 chars, non-blank); trim and lower-case the email and check its syntax; if invalid, throw `IllegalArgumentException` (→ 422).
  - **Token generation:** 32 `SecureRandom` bytes, base64url without padding.
  - **Core seat method** `takeSeat(slotId, first, last, email, source)`, in order:
    1. `lockEmail`.
    2. `lockById` the slot (404 if missing).
    3. If the slot's start time is ≤ now (`Clock`) → `ExamSlotClosedException`.
    4. If `existsUpcomingForEmail` → `ExamEmailAlreadyRegisteredException`.
    5. If `countBySlot ≥ capacity` → `ExamSlotFullException`.
    6. Insert, then register the confirmation email after commit.

  The class is `@Transactional`.
- [X] T013 [P] Create `front-end/src/lib/exams.ts` with an `apiCall` helper (same shape as `lib/testimonials.ts`, `credentials: "include"`) and the TypeScript types for every DTO in contracts/exams-api.md (`PublicExamSlot`, `RegistrationConfirmation`, `OwnRegistration`, `AdminExamSlot`, `AdminExamRegistration`, `ExamSlotInput`, `RegistrantInput`). Leave the endpoint functions to each story.
- [X] T014 [P] Add an `exams` key group (Spanish strings: `exams.public.*`, `exams.manage.*`, `exams.admin.*`, `exams.errors.*` keyed by error code) to `front-end/src/i18n/locales/es.ts`, and the same Spanish strings to `ro.ts` and `en.ts` so they type-check (research R9)

**Checkpoint**: Foundation ready. User story work can now begin.

---

## Phase 3: User Story 1 - University student registers for an exam slot (Priority: P1) 🎯 MVP

**Goal**: An anonymous student opens `/examenes`, sees upcoming slots with seats left (no personal data), registers, and gets a confirmation email with a personal link. From that link they can cancel or move to another slot.

**Independent Test**: Insert a slot directly in SQL (or through the US2 API, if it's done). In a private window, register on `/examenes` and check the on-screen confirmation, the Mailpit email and the decreased seat count. Open the link, move, then cancel (quickstart scenarios 2–4, 6).

### Tests for User Story 1

All exam integration tests (here and in US2, US3 and Polish) follow these rules, because the limiter is a singleton shared by the whole Spring test context:
- They are named `*IntegrationTest`, like the existing tests.
- They call `ExamRegistrationRateLimiter.reset()` in `@BeforeEach`.
- They set the client IP per request with a MockMvc `RequestPostProcessor` (`req.setRemoteAddr(…)`). MockMvc bypasses Tomcat's `RemoteIpValve`, so an `X-Forwarded-For` header would be ignored.

- [X] T015 [P] [US1] Integration test `back-end/src/test/java/com/kuky/backend/exams/ExamPublicRegistrationIntegrationTest.java` covering:
  - successful register (201, seat count −1);
  - duplicate email, case-insensitive and with spaces, for the same and another slot → 409 `EXAM_EMAIL_ALREADY_REGISTERED`;
  - full slot → 409 `EXAM_SLOT_FULL`;
  - started slot → 409 `EXAM_SLOT_CLOSED`;
  - validation errors;
  - an 11th attempt from the same `remoteAddr` → 429, while a 12th from a different `remoteAddr` succeeds; a request with a forged `X-Forwarded-For` but the same `remoteAddr` is still counted against that address;
  - `GET /api/v1/exams/slots` and the register response contain none of the seeded registrants' names or emails (SC-004);
  - registering an email that belongs to a `users` row leaves `users` and `bookings` unchanged (SC-006).
- [X] T016 [P] [US1] Concurrency test `back-end/src/test/java/com/kuky/backend/exams/ExamCapacityConcurrencyIntegrationTest.java` (SC-002). Each request uses a distinct `remoteAddr` (`10.0.0.<n>`), so the rate limit doesn't interfere.
  - 50 distinct emails registering in parallel (`ExecutorService` + `CountDownLatch`) for a 30-seat slot → exactly 30 × 201 and 20 × 409, with 30 rows in the database;
  - 5 parallel registrations with the same email for different slots → exactly 1 row.
- [X] T017 [P] [US1] Integration test `back-end/src/test/java/com/kuky/backend/exams/ExamSelfServiceIntegrationTest.java` covering:
  - `GET` by token shows only the owner's data (no email echoed back);
  - move to a free slot swaps the seat counts and keeps the token;
  - move to a full slot → 409 and the original seat is kept;
  - move to the same slot → 422;
  - cancel → 204, then `GET` → 404;
  - a started slot → `active: false`, and cancel/move → 409 `EXAM_SLOT_CLOSED`;
  - an unknown token → 404.

### Implementation for User Story 1

- [X] T018 [US1] In `exams/service/ExamRegistrationService.java`, add these public operations:
  - `registerPublic(request, ip)`: rate limit, then `takeSeat(…, PUBLIC)`.
  - `findOwn(token)`: returns `active` = slot start > now.
  - `cancelOwn(token)`: deletes the row and sends the cancellation email after commit.
  - `moveOwn(token, targetSlotId, ip)`:
    1. Rate limit.
    2. Lock the email.
    3. Lock both slots in ascending UUID order.
    4. Check: the current and target slots are both upcoming, else 409 `EXAM_SLOT_CLOSED`; the target is not the current slot, else 422; the target has a free seat, else 409 `EXAM_SLOT_FULL`.
    5. `updateSlot`, then send the confirmation email after commit.
- [X] T019 [US1] Create DTO records in `exams/dto/`: `PublicExamSlotResponse` (`id, date, time, startsAt, classroom, capacity, seatsLeft`), `RegisterRequest` (bean validation `@NotBlank`/`@Size(max=100)`/`@Email`/`@NotNull slotId`), `RegistrationConfirmationResponse`, `OwnRegistrationResponse` (`firstName, lastName, slot{id,date,time,classroom}, active`), `MoveRequest` (`@NotNull slotId`)
- [X] T020 [US1] Create `exams/controller/ExamPublicController.java` mapping `GET /api/v1/exams/slots`, `POST /api/v1/exams/registrations` (201, IP via `ClientIp`), `GET`/`DELETE /api/v1/exams/registrations/{token}`, and `POST /api/v1/exams/registrations/{token}/move`, per contracts/exams-api.md
- [X] T021 [P] [US1] Add `getExamSlots`, `registerForExam`, `getOwnRegistration`, `cancelOwnRegistration` and `moveOwnRegistration` to `front-end/src/lib/exams.ts`
- [X] T022 [P] [US1] Create `front-end/src/components/exams/ExamSlotList.tsx`: slots grouped and ordered by date, each card shows the date (Spanish long form), time with a "hora de Rumanía" label, classroom and "N plazas libres" or "Completo" (disabled), with a single selected slot. Reusable by the move flow via `selectable`/`excludeSlotId` props.
- [X] T023 [P] [US1] Create `front-end/src/components/exams/ExamRegistrationForm.tsx`: first name, last name and email (Shadcn `Input`/`Label`/`Button`), client-side required and max-length checks, submit via `registerForExam`, then a confirmation panel ("Te hemos enviado un correo…") with the slot details. Map error codes to the `exams.errors.*` messages. On `EXAM_SLOT_FULL`, ask the parent to reload the slots.
- [X] T024 [US1] Create route `front-end/src/routes/examenes.tsx`:
  - `head()` uses `seo({ title: "Exámenes", path: "/examenes" })` plus `{ name: "robots", content: "noindex, nofollow" }`.
  - It loads slots in `useEffect` (SSR-safe) and renders `ExamSlotList` + `ExamRegistrationForm`.
  - Empty state: "No hay exámenes disponibles en este momento".
  - It works on phone widths.
- [X] T025 [P] [US1] Create `front-end/src/components/exams/ExamManageView.tsx`:
  - Shows the student's name and slot details.
  - "Cancelar inscripción" asks for confirmation in a Shadcn `AlertDialog`.
  - "Cambiar de examen" opens `ExamSlotList` (excluding the current slot), confirms, and calls the move.
  - Inactive or 404 state: "Esta inscripción ya no está activa", with a link to `/examenes`.
- [X] T026 [US1] Create route `front-end/src/routes/examenes_.gestionar.$token.tsx`: `head()` has `noindex, nofollow` and `{ name: "referrer", content: "no-referrer" }`. It loads `getOwnRegistration(token)` in `useEffect` and renders `ExamManageView`.
- [X] T027 [P] [US1] Add `"Disallow: /examenes"` to `front-end/src/routes/robots[.]txt.ts`, and confirm `front-end/src/routes/sitemap[.]xml.ts` doesn't list it

**Checkpoint**: US1 works on its own with slots seeded by SQL (MVP).

---

## Phase 4: User Story 2 - Paula manages exam slots (Priority: P2)

**Goal**: A new **Exámenes** admin tab where Paula creates, edits and deletes slots and sees seats taken. Students get emails when a slot they're in is changed or deleted.

**Independent Test**: Quickstart scenario 1 and steps 5–6 of scenario 5: create a slot and see it on `/examenes`; edit the classroom (registrants are emailed); lowering capacity below the count is refused; delete with a count warning (registrants are emailed); a non-admin gets 403.

### Tests for User Story 2

- [X] T028 [P] [US2] Integration test `back-end/src/test/java/com/kuky/backend/exams/ExamSlotAdminIntegrationTest.java` covering:
  - create, list (upcoming ascending, then past descending, with `seatsTaken` and `purgeOn`), update and delete;
  - create with a past date or time → 422; on update, changing the date or time to the past → 422, while editing a past slot's classroom or capacity without touching its date or time → 200 (FR-015);
  - deleting an upcoming slot emails its registrants, deleting a past slot emails nobody; capacity 0 → 400/422; capacity below seats taken → 409 `EXAM_CAPACITY_BELOW_REGISTRATIONS`;
  - delete cascades the registrations;
  - a non-admin or anonymous caller → 401/403;
  - a date entered as `2027-03-28` `09:00` (the DST switch day) round-trips unchanged.

### Implementation for User Story 2

- [X] T029 [US2] Create DTOs `exams/dto/ExamSlotRequest.java` (`@NotNull date`, `@NotNull time` as `"HH:mm"`, `@NotBlank @Size(max=100) classroom`, `@Min(1) capacity`) and `exams/dto/AdminExamSlotResponse.java` (`id, date, time, startsAt, classroom, capacity, seatsTaken, upcoming, purgeOn`)
- [X] T030 [US2] Create `exams/service/ExamSlotAdminService.java` (`@Transactional`) with:
  - `list()`;
  - `create(req)`: future start time only;
  - `update(id, req)`:
    1. `lockById`.
    2. Only if the date or time changed, check that the new start time is in the future (past slots stay editable, FR-015). Check that capacity ≥ `countBySlot`.
    3. Update.
    4. If date, time or classroom changed and the slot has registrations, send the slot-changed email to each registrant after commit.
  - `delete(id)`: if the slot is upcoming, collect its registrants first and send them the slot-cancelled email after commit; then delete.
- [X] T031 [US2] Create `exams/controller/ExamAdminController.java` with `GET`/`POST /api/v1/admin/exams/slots` and `PUT`/`DELETE /api/v1/admin/exams/slots/{id}`
- [X] T032 [P] [US2] Add `getAdminExamSlots`, `createExamSlot`, `updateExamSlot` and `deleteExamSlot` to `front-end/src/lib/exams.ts`
- [X] T033 [P] [US2] Create `front-end/src/components/admin/exams/ExamSlotDialog.tsx`: a Shadcn `Dialog` form for date, time (24 h), classroom and capacity, used for both create and edit. It shows server errors (capacity-below-count message).
- [X] T034 [US2] Create `front-end/src/components/admin/exams/ExamsTab.tsx`:
  - Upcoming and past sections; rows show date, time (with the "hora de Rumanía" label, FR-025), classroom and "ocupadas / capacidad"; past rows also show "Se eliminará el {purgeOn}".
  - "Nuevo examen" and edit buttons open `ExamSlotDialog`.
  - Delete uses an `AlertDialog` stating "Hay N alumnos inscritos; recibirán un aviso". For past slots it says "Hay N alumnos inscritos" with no email notice (FR-017).
  - A row-selection slot is left for the registrations panel (US3).
- [X] T035 [US2] Add the **Exámenes** tab (`value="exams"`, label `t("admin.tabs.exams")`) with `ExamsTab` to `front-end/src/components/admin/AdminPanel.tsx`, and add `admin.tabs.exams: "Exámenes"` to `front-end/src/i18n/locales/{es,ro,en}.ts`

**Checkpoint**: US1 + US2 work. Paula runs exam slots with no SQL.

---

## Phase 5: User Story 3 - Paula manages registrations (Priority: P3)

**Goal**: Per slot, Paula sees all registrants, adds one manually, removes one, and exports CSV.

**Independent Test**: Quickstart scenario 5 steps 1–4: list sorted by last name, manual add (email sent, seat taken), remove (email sent, seat freed), CSV opens in Excel with diacritics.

### Tests for User Story 3

- [X] T036 [P] [US3] Integration test `back-end/src/test/java/com/kuky/backend/exams/ExamRegistrationAdminIntegrationTest.java` covering:
  - the list is sorted by last name and never includes `manageToken`;
  - manual add obeys the capacity, duplicate-email and started-slot rules, and is not rate-limited (12 adds succeed);
  - remove frees the seat and the token then returns 404;
  - the CSV has a BOM, `;` separators, the header `Apellido;Nombre;Email;Fecha de inscripción`, and a name starting with `=` is exported prefixed with `'`.

### Implementation for User Story 3

- [X] T037 [US3] In `exams/service/ExamRegistrationService.java`, add:
  - `addByAdmin(slotId, req)`: `takeSeat(…, ADMIN)` with no rate limit.
  - `removeByAdmin(registrationId)`: if the slot is upcoming, send the cancellation email after commit; then delete.
  - `listForSlot(slotId)`: 404 if the slot is missing.
- [X] T038 [US3] Create `exams/dto/AdminExamRegistrationResponse.java` (`id, firstName, lastName, email, registeredAt, source`) and the CSV writer `exams/service/ExamRegistrationsCsv.java`:
  - UTF-8 with BOM, `;` separator, all fields quoted with `"` doubled;
  - a cell starting with `=`, `+`, `-` or `@` is prefixed with `'`;
  - registration time shown in Europe/Bucharest.
- [X] T039 [US3] Add to `exams/controller/ExamAdminController.java`:
  - `GET` and `POST /api/v1/admin/exams/slots/{id}/registrations`;
  - `DELETE /api/v1/admin/exams/registrations/{registrationId}`;
  - `GET /api/v1/admin/exams/slots/{id}/registrations.csv`, with `Content-Disposition` filename `examen-{date}-{HHmm}.csv`.
- [X] T040 [P] [US3] Add `getSlotRegistrations`, `addRegistration`, `removeRegistration` and `downloadRegistrationsCsv` (fetch blob with credentials, then trigger the download from an object URL inside the click handler) to `front-end/src/lib/exams.ts`
- [X] T041 [US3] Create `front-end/src/components/admin/exams/ExamRegistrationsPanel.tsx`:
  - A table of last name, first name, email and registration time (labelled "hora de Rumanía", FR-025), with a source badge "Añadido por ti" for `ADMIN`.
  - An inline add form with first name, last name and email.
  - A remove button per row with an `AlertDialog`; it says "recibirá un aviso" only for upcoming slots (FR-020).
  - An "Exportar CSV" button.
  - After add or remove, the counts in `ExamsTab` refresh through a callback.
- [X] T042 [US3] Wire `ExamRegistrationsPanel` into `front-end/src/components/admin/exams/ExamsTab.tsx` so it expands under the selected slot row (one open at a time)

**Checkpoint**: All three stories work.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T043 [P] Create `exams/service/ExamPurgeScheduler.java`: `@Scheduled(cron = "0 30 3 * * *", zone = "Europe/Bucharest")`. It calls `ExamSlotRepository.deleteWithLocalDateOnOrBefore(today(Clock) − 90 days)`, logs the count, and sends no emails.
- [X] T044 [P] Integration test `back-end/src/test/java/com/kuky/backend/exams/ExamPurgeSchedulerIntegrationTest.java` with a fixed `Clock`: slots dated 91 and 90 days ago are deleted with their registrations, and a slot dated 89 days ago is kept (FR-022a)
- [X] T045 [P] Integration test `back-end/src/test/java/com/kuky/backend/exams/ExamEmailIntegrationTest.java` (or unit test with a mocked `JavaMailSender`) covering:
  - the confirmation, slot-changed, slot-cancelled and registration-cancelled emails go to the right recipients with the management link where specified;
  - a mail failure doesn't roll back the registration;
  - a rolled-back registration (e.g. a full slot) sends no email.
- [X] T046 Update `CLAUDE.md`: add an **Exam registration** bullet under "Key implementation notes → Back-end", covering:
  - it is a separate `exams` package with no user, role or booking coupling;
  - the slot row lock and the email advisory lock;
  - the raw `manage_token`;
  - the 90-day purge;
  - `/api/v1/exams/**` is `permitAll()`.

  Add rows to "Current pages" for `/examenes` and `/examenes/gestionar/$token` (hidden, noindex), and mention the **Exámenes** tab in the `/panel` row.
- [X] T047 Run `npm run lint && npm run format && npm run build` in `front-end/` and `./gradlew build` in `back-end/`, then fix any findings
- [X] T048 Browser verification of quickstart scenarios 1–7 against local back-end + Mailpit, including:
  - a phone-width check (375 px) of `/examenes` and the management page;
  - a check that no site navigation links to `/examenes`;
  - for SC-005, timing that the confirmation email shows up in Mailpit within 2 minutes of submitting;
  - for SC-001 and SC-003, timing a registration (< 1 min), creating a slot (< 30 s) and finding a registrant (< 15 s).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none. T001 first; T002/T003 in parallel.
- **Foundational (Phase 2)**: needs T001. T006 needs T005. T010 needs T009. T012 needs T004, T007, T008, T009, T010, T011. Front-end T013/T014 are independent of the back-end.
- **US1 (Phase 3)**: needs Phase 2. It's the MVP.
- **US2 (Phase 4)**: needs Phase 2 only. It can run alongside US1 (different controller, service and components). T035 touches `AdminPanel.tsx` and the locale files, so it's done after T014.
- **US3 (Phase 5)**: needs T031 (admin controller exists) and T034 (tab exists).
- **Polish (Phase 6)**: T043/T044/T045 need Phase 2 (T045 also needs T018 and T030). T046–T048 come last.

### User Story Dependencies

- **US1**: independent; slots can be seeded by SQL.
- **US2**: independent of US1 (the "slot changed/cancelled" emails reuse T010 from Foundational).
- **US3**: extends US2's controller and tab, but its functionality is independent of US1.

### Within Each User Story

- Tests are written first and expected to fail.
- Back-end: service → DTO → controller. Front-end: lib functions → components → route or tab wiring.

### Parallel Opportunities

- Phase 1: T002 ∥ T003.
- Phase 2: T004, T005, T007, T008, T009, T011, T013 and T014 all touch different files. T010 follows T009.
- US1: tests T015 ∥ T016 ∥ T017. Front-end T021–T023, T025 and T027 run in parallel with the back-end T018–T020.
- US2 can run while US1 is in progress.
- Polish: T043 ∥ T044 ∥ T045.

---

## Parallel Example: User Story 1

```bash
# Tests together:
Task: "T015 ExamPublicRegistrationIntegrationTest"
Task: "T016 ExamCapacityConcurrencyIntegrationTest"
Task: "T017 ExamSelfServiceIntegrationTest"

# Front-end alongside back-end T018–T020:
Task: "T022 ExamSlotList.tsx"
Task: "T023 ExamRegistrationForm.tsx"
Task: "T025 ExamManageView.tsx"
Task: "T027 robots.txt Disallow"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2.
2. Phase 3 (US1). Seed a slot with SQL and validate quickstart scenarios 2–4 and 6.
3. Paula could use this for a first exam session, with slots created by SQL.

### Incremental Delivery

1. + US2: Paula creates and edits slots herself.
2. + US3: Paula fixes registrations and exports lists.
3. + Polish: the purge job (must ship before the first exam reaches 90 days in the past), docs, full browser pass.

---

## Notes

- Never edit `front-end/src/routeTree.gen.ts`. It is regenerated when the two new route files are added.
- Client-only code (fetching, CSV download) belongs in `useEffect` or event handlers (SSR).
- Emails are always sent after commit. A failed email never fails the request.
- `manageToken` must never appear in any admin or list response, or in application logs. The token is part of the request path for `/api/v1/exams/registrations/{token}`, so proxy or access logs may record it. This is accepted: the token only controls that student's own seat.

## Implementation notes (deviations from the tasks above)

- T014/T035: the `exams` strings and `admin.tabs.exams` exist only in `es.ts`. `ro.ts`/`en.ts` were not given copies: i18next's `fallbackLng: "es"` already serves the Spanish text, and copies would drift.
- T019: `RegisterRequest` and `RegistrantRequest` have no `@Email`. The service trims, lower-cases and validates the email, so an address typed with surrounding spaces is accepted, and an invalid one returns 422 `VALIDATION_ERROR`.
- Extra component `front-end/src/components/exams/ExamSlotDetails.tsx` (date, time, classroom block) shared by the confirmation and the personal-link page.
- `AdminPanel.tsx`: the tab row now wraps (`h-auto flex-wrap`); with the Exámenes tab it no longer fit on one line and made the page scroll sideways.
