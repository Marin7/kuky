# API Contract: Exam Registration

Errors use the standard shape `{"error":"CODE","message":"…"}` (Spanish messages). Times are Europe/Bucharest wall clock: `date` = `YYYY-MM-DD`, `time` = `HH:mm`. `startsAt` is the ISO instant, included for sorting only.

New error codes (map in `GlobalExceptionHandler`):

| Code | HTTP | When |
|------|------|------|
| `EXAM_SLOT_NOT_FOUND` | 404 | unknown slot id |
| `EXAM_REGISTRATION_NOT_FOUND` | 404 | unknown token or registration id (incl. cancelled/removed/purged) |
| `EXAM_SLOT_FULL` | 409 | no seat left at commit time |
| `EXAM_SLOT_CLOSED` | 409 | the slot has started (register / add / move to or from it / cancel) |
| `EXAM_EMAIL_ALREADY_REGISTERED` | 409 | email already holds an upcoming seat; message does not name the slot |
| `EXAM_CAPACITY_BELOW_REGISTRATIONS` | 409 | capacity edit below seats taken; message includes the count |
| `RATE_LIMIT_EXCEEDED` | 429 | existing code; > 10 register/move attempts per hour per IP |
| `VALIDATION_ERROR` | 400 / 422 | 400 for bean validation on the body, 422 for service-level rules (as today) |

---

## Public — `/api/v1/exams/**` (`permitAll()`, no cookie needed)

### `GET /api/v1/exams/slots`
Upcoming slots only, ordered by `startsAt`. **No personal data.**
```json
[
  { "id": "uuid", "date": "2027-01-20", "time": "09:00", "startsAt": "2027-01-20T07:00:00Z",
    "classroom": "Aula 2.14", "capacity": 30, "seatsLeft": 18 }
]
```

### `POST /api/v1/exams/registrations` (rate-limited)
```json
{ "slotId": "uuid", "firstName": "Ioana", "lastName": "Popescu", "email": "ioana@example.com" }
```
`201`:
```json
{ "slot": { "id": "uuid", "date": "2027-01-20", "time": "09:00", "classroom": "Aula 2.14" },
  "firstName": "Ioana", "lastName": "Popescu" }
```
The token is **not** returned. It is only sent by email, so the page cannot be used to confirm whether someone else's address is valid. Errors: 400/422 `VALIDATION_ERROR`, 404 `EXAM_SLOT_NOT_FOUND`, 409 `EXAM_SLOT_FULL` | `EXAM_SLOT_CLOSED` | `EXAM_EMAIL_ALREADY_REGISTERED`, 429.

### `GET /api/v1/exams/registrations/{token}`
```json
{ "firstName": "Ioana", "lastName": "Popescu",
  "slot": { "id": "uuid", "date": "2027-01-20", "time": "09:00", "classroom": "Aula 2.14" },
  "active": true }
```
`active: false` once the slot has started (no actions offered). 404 `EXAM_REGISTRATION_NOT_FOUND` when the registration no longer exists. The email is not echoed back.

### `DELETE /api/v1/exams/registrations/{token}`
Cancels: deletes the row, frees the seat, and sends the cancellation email after commit. `204`. Errors: 404, 409 `EXAM_SLOT_CLOSED`.

### `POST /api/v1/exams/registrations/{token}/move` (rate-limited)
```json
{ "slotId": "target-uuid" }
```
`200`: same body as `GET …/{token}`, now showing the new slot. A new confirmation email (with the same link) is sent. A move to the current slot → 422. Errors: 404 (token or target), 409 `EXAM_SLOT_FULL` (original seat kept) | `EXAM_SLOT_CLOSED` (current or target started), 429.

---

## Admin — `/api/v1/admin/exams/**` (`hasRole("ADMIN")`, existing matcher)

### `GET /api/v1/admin/exams/slots`
Upcoming slots first (ascending), then past slots (descending).
```json
[
  { "id": "uuid", "date": "2027-01-20", "time": "09:00", "startsAt": "…", "classroom": "Aula 2.14",
    "capacity": 30, "seatsTaken": 12, "upcoming": true, "purgeOn": null },
  { "id": "uuid", "date": "2026-11-10", "time": "10:00", "startsAt": "…", "classroom": "Aula 1.02",
    "capacity": 25, "seatsTaken": 25, "upcoming": false, "purgeOn": "2027-02-08" }
]
```

### `POST /api/v1/admin/exams/slots`
```json
{ "date": "2027-01-20", "time": "09:00", "classroom": "Aula 2.14", "capacity": 30 }
```
`201`: admin slot DTO. Errors: 400/422 `VALIDATION_ERROR` (past start, blank classroom, capacity < 1).

### `PUT /api/v1/admin/exams/slots/{id}`
Same body as POST. `200`: admin slot DTO. Past slots can be edited. Only a *changed* date/time that lands in the past is refused (422). If date, time or classroom changed and the slot has registrations, each registrant gets the "slot changed" email (with their link) after commit. Errors: 404, 409 `EXAM_CAPACITY_BELOW_REGISTRATIONS`, 422.

### `DELETE /api/v1/admin/exams/slots/{id}`
Deletes the slot and its registrations. For upcoming slots, each registrant gets the "slot cancelled" email. `204`. The confirmation dialog shows `seatsTaken` from the list beforehand. Errors: 404.

### `GET /api/v1/admin/exams/slots/{id}/registrations`
Ordered by `lastName`, then `firstName` (case-insensitive).
```json
[
  { "id": "uuid", "firstName": "Ioana", "lastName": "Popescu", "email": "ioana@example.com",
    "registeredAt": "2026-12-08T10:15:00Z", "source": "PUBLIC" }
]
```
`manageToken` is never returned. Errors: 404.

### `POST /api/v1/admin/exams/slots/{id}/registrations`
Body `{ "firstName", "lastName", "email" }`. Same rules as the public register (capacity, one upcoming seat per email, slot not started) but **not rate-limited**, `source = ADMIN`, and the same confirmation email is sent. `201`: admin registration DTO. Errors: as public register.

### `DELETE /api/v1/admin/exams/registrations/{registrationId}`
Removes the registration. If the slot is upcoming, the "registration cancelled" email is sent. `204`. Errors: 404.

### `GET /api/v1/admin/exams/slots/{id}/registrations.csv`
`text/csv; charset=UTF-8` with BOM, `Content-Disposition: attachment; filename="examen-2027-01-20-0900.csv"`, `;`-separated, header `Apellido;Nombre;Email;Fecha de inscripción`, formula-injection-safe (research R10).

---

## Front-end routes (UI contract)

| Route | Purpose | Head |
|-------|---------|------|
| `/examenes` | slot list + registration form + on-screen confirmation | `noindex, nofollow`; not in sitemap; `Disallow` in robots.txt |
| `/examenes/gestionar/$token` | own registration: details, cancel (with confirm), move (pick an upcoming slot with seats) or "ya no está activa" | `noindex, nofollow`, `referrer: no-referrer` |
| `/panel` → **Exámenes** tab | slot list, create/edit dialog, delete with count warning, registrations panel with add/remove/CSV | existing admin page |

## Emails (Spanish, plain text, sent after commit; failures logged only)

| Trigger | Subject (draft) | Contains |
|---------|-----------------|----------|
| register / admin add / move | `Inscripción confirmada: examen del {fecha}` | name, date, time (hora de Rumanía), classroom, management link |
| slot edited (date/time/classroom) | `Cambios en tu examen del {fecha}` | new details, management link |
| slot deleted | `Examen cancelado: {fecha}` | old details, register again at `/examenes` |
| student cancel / admin remove | `Inscripción cancelada: examen del {fecha}` | details, register again at `/examenes` |
