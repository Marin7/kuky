# Data Model: University Exam Registration Zone

Migration: `back-end/src/main/resources/db/migration/V33_1__exam_registration.sql`. No changes to existing tables, and no foreign keys to `users`, `bookings` or any other existing table (FR-023).

## `exam_slots`

| Column | Type | Rules |
|--------|------|-------|
| `id` | `uuid` PK | `DEFAULT gen_random_uuid()` |
| `starts_at` | `timestamptz NOT NULL` | Built from admin `date` + `time` in Europe/Bucharest (research R5) |
| `classroom` | `varchar(100) NOT NULL` | trimmed, non-blank |
| `capacity` | `integer NOT NULL` | `CHECK (capacity >= 1)` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | set on every edit |

Index: `exam_slots_starts_at_idx (starts_at)`.

Derived values (not stored):
- `seats_taken` = `COUNT(exam_registrations WHERE slot_id = id)`
- `seats_left` = `capacity − seats_taken`
- `upcoming` = `starts_at > now()`
- `purge_on` = local date of `starts_at` + 90 days (research R7)

Validation (service layer, 422 `VALIDATION_ERROR` unless noted):
- create: `date`/`time` required and in the future; `classroom` 1–100 chars after trim; `capacity` ≥ 1.
- update: same field rules. Past slots stay editable: a *changed* date/time that lands in the past → 422; an unchanged past date/time is accepted (FR-015). `capacity < seats_taken` → 409 `EXAM_CAPACITY_BELOW_REGISTRATIONS` (message includes the count, FR-015).

## `exam_registrations`

| Column | Type | Rules |
|--------|------|-------|
| `id` | `uuid` PK | `DEFAULT gen_random_uuid()` |
| `slot_id` | `uuid NOT NULL` | FK → `exam_slots(id) ON DELETE CASCADE` |
| `first_name` | `varchar(100) NOT NULL` | trimmed, non-blank, any Unicode letters/diacritics |
| `last_name` | `varchar(100) NOT NULL` | same |
| `email` | `varchar(254) NOT NULL` | trimmed + lower-cased, syntactically valid |
| `manage_token` | `varchar(64) NOT NULL UNIQUE` | 43-char base64url random (research R3) |
| `source` | `varchar(10) NOT NULL` | `CHECK (source IN ('PUBLIC','ADMIN'))` |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | the "registration time" shown to Paula; unchanged by a move |

Indexes: `exam_registrations_slot_idx (slot_id)`, `exam_registrations_email_idx (email)`.

Invariants (enforced in `ExamRegistrationService`, research R1/R2):
- **Capacity**: per slot, `COUNT(*) ≤ capacity` (slot row lock).
- **One upcoming seat per email**: at most one row with a given `email` whose slot has `starts_at > now()` (advisory lock on the email + existence check). Violation → 409 `EXAM_EMAIL_ALREADY_REGISTERED`.
- Seat-taking operations on a slot with `starts_at <= now()` → 409 `EXAM_SLOT_CLOSED`.

## Lifecycle

```text
                register (public) / add (admin)
   (none) ───────────────────────────────────────▶ ACTIVE  (row exists, slot upcoming)
                                                     │  │
             move (student, upcoming target w/ seat) │  │ slot starts
             → same row, new slot_id, same token     │  ▼
                                                     │ PAST (row exists, link shows "no longer active")
   cancel (student) / remove (admin) / slot deleted  │  │
   ◀─────────────────────────────────────────────────┘  │ 90 days after slot date
   (row deleted → link 404 → "no longer active")         ▼
                                                     PURGED (slot + rows deleted, no email)
```

"Cancelled" is not stored. Cancelled and removed registrations are deleted immediately (FR-022a).

## Java model

- `ExamSlot(UUID id, Instant startsAt, String classroom, int capacity, Instant createdAt, Instant updatedAt)`
- `ExamRegistration(UUID id, UUID slotId, String firstName, String lastName, String email, String manageToken, RegistrationSource source, Instant createdAt)`
- `enum RegistrationSource { PUBLIC, ADMIN }`
