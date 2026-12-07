# Quickstart: Validating the Exam Registration Zone

## Prerequisites

- Local Postgres `kuky_dev`, Mailpit (SMTP `:1025`, UI http://localhost:8025), as in CLAUDE.md.
- Back-end: `cd back-end; ./gradlew bootRun --args='--spring.profiles.active=local'`. Flyway applies `V33_1__exam_registration.sql`.
- Front-end: `cd front-end; npm run dev` → http://localhost:8080
- An admin account (the `TEACHER_EMAIL` account, promoted by `AdminBootstrap`).

Contracts: [contracts/exams-api.md](contracts/exams-api.md). Data rules: [data-model.md](data-model.md).

## Scenarios

### 1. Paula creates slots (US2)
1. Log in as admin → `/panel` → **Exámenes** tab.
2. Create slot A (tomorrow 09:00, "Aula 2.14", capacity 2) and slot B (day after, 11:00, "Aula 1.02", capacity 30).
3. **Expect**: both listed with "0 / 2" and "0 / 30", times exactly as typed.
4. Try a past date → validation error is shown.

### 2. Student registers anonymously (US1)
1. Private window (no cookie) → http://localhost:8080/examenes
2. **Expect**: slots A and B show date, time (labelled Romanian time), classroom and seats left. No names anywhere. The page source has `<meta name="robots" content="noindex, nofollow">`. No link to `/examenes` exists in the site header or footer.
3. Register "Ștefan Brâncuși / stefan@example.com" in A.
4. **Expect**: on-screen confirmation. Mailpit has "Inscripción confirmada" with the details and a `/examenes/gestionar/<token>` link. A shows 1 seat left.
5. Register `STEFAN@example.com ` in B → **Expect** "ya inscrito" error, B unchanged.

### 3. Capacity and full slot (US1, FR-008)
1. Register a second person in A → A shows "Completo" and can't be selected.
2. Concurrency (automated): the integration test fires 50 parallel registrations at a 30-seat slot. **Expect** exactly 30 × 201 and 20 × 409 `EXAM_SLOT_FULL`.

### 4. Self-service link (FR-011)
1. Open Ștefan's link → details shown, with no email or other people.
2. Move to B → A frees a seat, B loses one, and a new confirmation email arrives with the same link.
3. Cancel (confirm dialog) → the page shows "ya no está activa", a cancellation email arrives, and B regains the seat. Re-opening the link shows "ya no está activa".

### 5. Paula manages registrations (US3)
1. **Exámenes** → slot B → registrations panel lists name, email, time, sorted by last name.
2. Add "Ana Pérez / ana@example.com" manually → a confirmation email arrives (with link), and the seat count updates on `/examenes`.
3. Remove her → a cancellation email arrives and the seat is freed.
4. Export CSV → opens in Excel with diacritics intact, `;` columns.
5. Edit B's classroom with registrants → each gets a "Cambios en tu examen" email. Lower capacity below the count → refused with the count.
6. Delete B → the warning states the count. On confirm, each registrant gets "Examen cancelado".

### 6. Rate limit (FR-012)
Submit 11 registration attempts from one IP within an hour → the 11th returns 429 and the page shows "Inténtalo más tarde".

### 7. Privacy and separation (FR-004, FR-023, SC-004, SC-006)
- DevTools → Network on `/examenes`: no response contains names or emails.
- Registering an email that belongs to a site user changes nothing in `users`, `bookings` or the `/reservas` schedule.
- As a logged-in non-admin, `GET /api/v1/admin/exams/slots` → 403.

### 8. Purge (FR-022a)
Automated integration test with a fixed `Clock`: a slot dated 91 days ago is deleted with its registrations, and a slot dated 89 days ago is kept. The admin list shows `purgeOn` for past slots.

## Commands

```bash
cd back-end && ./gradlew test --tests 'com.kuky.backend.exams.*'   # CI (needs Postgres)
cd front-end && npm run lint && npm run build
```
