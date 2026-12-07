# Feature Specification: University Exam Registration Zone

**Feature Branch**: `083-exam-registration`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Hidden university exam registration zone. Paula configures exam slots from a new admin panel tab (date, start time, classroom, capacity). Students without accounts open a hidden link (not linked anywhere on the site), see the slots with seats remaining, and register for one slot with first name, last name and email; they then receive a confirmation email. Students never see who else registered. In the admin tab Paula sees all registrations per slot, can remove a registration and add a student manually. Capacity must be enforced atomically. Fully separate from user accounts, roles and class bookings."

## Overview

Paula also teaches at a university and needs a simple way for her university students to pick an exam slot. These students are not site users: they never create an account, never log in, and never appear among Paula's private students. They reach a page through a link Paula gives them (it is not linked from anywhere on the public site), see the available exam slots, and reserve a seat with their name and email. Paula manages the slots and the registrations from a dedicated area of her control panel.

## Clarifications

### Session 2026-12-07

- Q: How hidden must the exam link be? → A: A fixed unlisted address (`/examenes`); anyone who knows it can use it — no secret code, no regeneration.
- Q: How many registrations may one email hold? → A: One across all upcoming slots — a student holds exactly one exam seat at a time.
- Q: Can a student change their own registration? → A: Yes — the confirmation email contains a personal link from which the student can cancel or move to another upcoming slot with free seats.
- Q: How long is registrants' personal data kept? → A: Auto-deleted a fixed time after the exam (90 days after the slot's date), together with the slot.
- Q: Which language for the exam page, personal link page and emails? → A: Spanish only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - University student registers for an exam slot (Priority: P1)

A university student opens the link Paula shared. They see the list of upcoming exam slots, each showing the date, start time, classroom and how many seats are still free. They pick a slot with free seats, enter their first name, last name and email, and submit. The page confirms the registration and the student receives a confirmation email with the slot details (date, start time, classroom).

**Why this priority**: This is the whole point of the feature; without it nothing else has value. It can be demonstrated with slots inserted directly by an administrator.

**Independent Test**: With at least one upcoming slot that has free seats, open the link in a browser that is not logged in, register, and verify the on-screen confirmation, the confirmation email, and that the slot's free-seat count decreased by one.

**Acceptance Scenarios**:

1. **Given** an upcoming slot with capacity 30 and 12 registrations, **When** a visitor opens the exam link, **Then** they see that slot with its date, start time, classroom and "18 seats left", and no names or emails of other registrants anywhere on the page.
2. **Given** a slot with free seats, **When** a student submits a valid first name, last name and email, **Then** the registration is saved, the page shows a confirmation with the slot details, and a confirmation email is sent to that address.
3. **Given** a slot with 1 free seat, **When** two students submit registrations for it at the same moment, **Then** exactly one succeeds and the other is told the slot is full and invited to pick another slot.
4. **Given** a slot with no free seats, **When** a visitor views the page, **Then** the slot is shown as full and cannot be selected.
5. **Given** a slot whose start time has passed, **When** a visitor views the page, **Then** that slot is not offered.
6. **Given** an email already registered for any upcoming slot, **When** someone tries to register that email (any letter case) for the same or another upcoming slot, **Then** the registration is refused with a clear message that does not reveal which slot, and no second seat is taken.
7. **Given** the student is not logged in to the site (or is logged in as any kind of user), **When** they use the exam page, **Then** it behaves the same — no login is ever requested and no account is created or touched.
8. **Given** a registered student, **When** they open the personal link from their confirmation email and cancel, **Then** the seat is freed, the link shows the registration as cancelled, they receive a cancellation email, and they may register again from `/examenes`.
9. **Given** a registered student and another upcoming slot with free seats, **When** they open their personal link and move to that slot, **Then** their seat moves (old slot +1 free, new slot −1 free) and they receive a confirmation email with the new date, time and classroom.
10. **Given** a registered student whose target slot fills while they are choosing, **When** they confirm the move, **Then** the move is refused and they keep their original seat.
11. **Given** a registration whose slot has started, or that was cancelled or removed by Paula, **When** the student opens the personal link, **Then** they see it is no longer active and no action is offered.

---

### User Story 2 - Paula manages exam slots (Priority: P2)

From a new "Exámenes" area in her control panel, Paula creates exam slots by entering a date, start time, classroom and capacity. She can edit or delete a slot and sees for each one how many seats are taken.

**Why this priority**: Required for Paula to operate the feature herself; without it slots would have to be created by hand in the database.

**Independent Test**: As admin, create a slot, verify it appears on the public exam page with the full capacity free, edit its classroom and see the change on the public page, then delete it and see it disappear.

**Acceptance Scenarios**:

1. **Given** Paula is in the admin exam area, **When** she creates a slot with date, start time, classroom and capacity, **Then** it appears in her list and on the public exam page.
2. **Given** a slot with 10 registrations, **When** Paula tries to lower its capacity to 8, **Then** the change is refused with a message saying 10 seats are already taken.
3. **Given** a slot with registrations, **When** Paula edits its date, time or classroom, **Then** the change is saved and each registered student is emailed the updated details.
4. **Given** a slot with registrations, **When** Paula deletes it, **Then** she is first warned how many students are registered; on confirmation the slot and its registrations are removed and each registered student is emailed that the slot was cancelled.
5. **Given** a non-admin (anonymous, user or student), **When** they try to reach the admin exam area or its operations, **Then** access is denied.

---

### User Story 3 - Paula manages registrations (Priority: P3)

For each slot Paula sees the full list of registered students (first name, last name, email, registration time). She can remove a registration (freeing the seat) and add a student manually by entering their first name, last name and email.

**Why this priority**: Handles real-world corrections (a student emailed her instead of using the link, a student dropped out, a duplicate) but the feature is usable without it for a first exam session.

**Independent Test**: As admin, open a slot's registration list, add a student manually and verify the free-seat count on the public page decreases and the student receives a confirmation email; remove a registration and verify the seat becomes free again.

**Acceptance Scenarios**:

1. **Given** a slot with registrations, **When** Paula opens it, **Then** she sees every registrant's first name, last name, email and registration time.
2. **Given** a registration, **When** Paula removes it, **Then** the seat is freed immediately and the student is emailed that their registration was cancelled.
3. **Given** a slot with free seats, **When** Paula adds a student manually, **Then** the same validation and duplicate rules as public registration apply, the seat is taken, and the student receives the same confirmation email.
4. **Given** a full slot, **When** Paula tries to add a student manually, **Then** it is refused; she must first raise the capacity.
5. **Given** the registration list, **When** Paula wants to share it (for example with the university), **Then** she can export the list of a slot as a spreadsheet-compatible file.

---

### Edge Cases

- Two submissions race for the last seat → exactly one wins (FR-008).
- The free-seat count shown on the page is stale (another student took the last seat after the page loaded) → submission is refused with "slot full", and the list refreshes.
- The same email is submitted twice at the same moment (double click, two tabs, two slots) → at most one registration is created (FR-010 is enforced as strictly as capacity).
- Email address with different letter case or surrounding spaces → treated as the same address.
- Names with diacritics (ă, â, î, ș, ț, ñ, á…) or hyphens/apostrophes → accepted and shown correctly in the page, the admin list and the emails.
- The confirmation email cannot be sent (mail server down) → the registration still stands, the page still confirms on screen, and the failure is logged; Paula can see the registration in her list.
- A slot's start time passes → it stops being offered publicly but remains visible (with its registrations) in the admin area.
- A student opens their personal link after the slot was auto-deleted (FR-022a) → they see the registration is no longer active, same as a cancelled one.
- No upcoming slots exist → the public page says no exam slots are currently available.
- Someone repeatedly submits the form (bot or abuse) → submissions from the same origin are throttled (FR-012).
- A visitor guesses or is forwarded the page address → they can register like any student (accepted trade-off, FR-002); Paula removes unwanted registrations from the admin area.

## Requirements *(mandatory)*

### Functional Requirements

**Public exam page**

- **FR-001**: The system MUST provide a public exam registration page usable without any account or login, and MUST NOT link to it from any navigation, footer, homepage or sitemap; it MUST be excluded from search-engine indexing.
- **FR-002**: The page MUST live at the fixed address `/examenes`. Hiding it relies only on it not being linked or indexed (FR-001); there is no secret code or access control, and anyone who knows the address can view the slots and register. Protection against abuse comes from FR-010 and FR-012.
- **FR-003**: The page MUST list every slot whose start time is in the future, ordered by date and time, showing date, start time, classroom, capacity and the number of seats left; full slots MUST be shown as full and not selectable.
- **FR-004**: The page and every response it relies on MUST NOT reveal any registrant's name, email or any other personal data — only aggregate seat counts.
- **FR-005**: A student MUST be able to register for one slot by giving first name, last name and email; all three are required, names are trimmed and limited to 100 characters each, and the email must be a syntactically valid address (stored trimmed and lower-cased for comparison).
- **FR-006**: On successful registration the page MUST show a confirmation with the slot's date, start time and classroom, and the system MUST send a confirmation email containing the same details, the student's name and their personal management link (FR-011). Emails about slot changes (FR-016) also include that link.
- **FR-007**: A failure to send any email in this feature MUST NOT undo the registration or the admin action that triggered it; it MUST be logged.
- **FR-008**: The system MUST guarantee that a slot never holds more registrations than its capacity, including when several registrations (public or manual) for the same slot arrive simultaneously.
- **FR-009**: Registration MUST be refused for slots whose start time has passed.
- **FR-010**: An email address MUST hold at most one registration among all upcoming slots (slots whose start time has not passed). A registration attempt with an email that already holds an upcoming registration MUST be refused with a message saying that address is already registered for an exam, without revealing which slot or any other data. Registrations in past slots do not count, so the same student can register for a later exam period.
- **FR-011**: Every registration MUST have a personal management link (containing a long, unguessable code unique to that registration) included in the confirmation email. Opening it — without any login — MUST show only that registration (name, date, start time, classroom) and let the student:
  - **cancel** it, after a confirmation step: the seat is freed at once and a cancellation email is sent;
  - **move** it to another upcoming slot with free seats: the new seat is taken and the old one freed as a single step (if the new slot fills first, the move is refused and the original registration is kept), and a confirmation email with the new details is sent.
  Both actions are only possible until the registration's slot starts; after that, or once the registration was cancelled or removed, the link shows that the registration is no longer active. The link stays the same after a move. The management page MUST NOT reveal any other registrant's data.
- **FR-012**: The system MUST throttle registration attempts so a single origin cannot submit more than a small number of registrations within a short window (default: 10 per hour), returning a clear "try again later" message.

**Admin exam area**

- **FR-013**: The control panel MUST have a new exam area accessible only to the admin; every exam management operation MUST be refused to anyone else.
- **FR-014**: Paula MUST be able to create a slot with date, start time, classroom (free text, required, ≤ 100 characters) and capacity (whole number ≥ 1).
- **FR-015**: Paula MUST be able to edit any field of a slot, including a past slot; lowering capacity below the current number of registrations MUST be refused with a message stating the current count, and changing the date or time to a moment in the past MUST be refused (an unchanged past date/time is allowed).
- **FR-016**: When the date, start time or classroom of a slot with registrations changes, each registered student MUST be emailed the updated details.
- **FR-017**: Paula MUST be able to delete a slot after a confirmation that states how many students are registered; deleting removes its registrations and, if the slot is still upcoming, emails each registered student that the slot was cancelled (deleting a past slot sends no emails).
- **FR-018**: The admin slot list MUST show upcoming slots first (then past slots), each with date, start time, classroom, capacity and seats taken.
- **FR-019**: For each slot Paula MUST see all registrations: first name, last name, email and registration time, ordered by last name.
- **FR-020**: Paula MUST be able to remove a single registration; the seat becomes free at once and, if the slot is still upcoming, the student is emailed that the registration was cancelled.
- **FR-021**: Paula MUST be able to add a registration manually with first name, last name and email, subject to FR-005, FR-008, FR-009 and FR-010 (but not to the FR-012 throttle); the student receives the same confirmation email as a public registration.
- **FR-022**: Paula MUST be able to export a slot's registration list as a spreadsheet-compatible (CSV) file.
- **FR-022a**: The system MUST automatically and permanently delete every slot, together with all its registrations, once 90 days have passed since the slot's date; this runs without Paula's action and sends no emails. The admin slot list MUST show, for past slots, the date on which they will be deleted. Cancelled or removed registrations are deleted immediately rather than kept.

**Separation**

- **FR-023**: Exam registrations MUST be completely independent of site accounts, roles, class bookings, availability, learning content and notifications: registering never creates, reads or modifies an account, and an email that also belongs to a site user is treated purely as an email.
- **FR-024**: Exam slots MUST NOT block or affect the private-class booking schedule.

**Presentation**

- **FR-025**: All dates and times MUST be shown as the local wall-clock time of the university (Romania, Europe/Bucharest), labelled as such, regardless of the visitor's or Paula's browser time zone.
- **FR-026**: The public page, the personal management page and all emails of this feature MUST be in Spanish only, consistent with the rest of the site, and both pages MUST work on phones.

### Key Entities

- **Exam slot**: one exam sitting — date, start time (Romanian local time), classroom, capacity, creation/update times. Seats left = capacity − registrations.
- **Exam registration**: one student's seat in one slot — first name, last name, email (normalised), registration time, how it was created (public page or added by Paula), and a personal management code (unguessable, unique) used in the student's management link. Belongs to exactly one slot at a time (it can be moved by the student); removed with its slot.
## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A student who opens the link can complete a registration in under 1 minute, without creating an account.
- **SC-002**: In a test where 50 registrations are submitted simultaneously for a slot with 30 seats, exactly 30 succeed and 20 are told the slot is full.
- **SC-003**: Paula can create a slot in under 30 seconds and find any registered student's details in under 15 seconds.
- **SC-004**: 0 personal details of other registrants are visible from the public page or anything it loads (verified by inspecting the page and its network traffic).
- **SC-005**: 100% of successful registrations (public or manual) trigger a confirmation email attempt; with the mail server up, the email arrives within 2 minutes.
- **SC-006**: No site account, booking or class schedule changes as a result of any exam-zone action (verified by comparing before/after).

## Assumptions

- Exams take place in person in a university classroom; no Zoom/meeting link is involved.
- One teacher (Paula) is the only administrator; university students are never given any role on the site.
- Only a start time is needed per slot (no end time / duration); the classroom is free text.
- Registration stays open until the slot's start time; there is no separate closing time.
- Registration is single-step (no "click to confirm your email"); an email typo means the student does not receive the confirmation, and Paula can correct it by removing and re-adding.
- The duplicate-email refusal (FR-010) reveals to whoever submits it that the address holds some upcoming exam seat (not which one); this is accepted, since the page is unlisted and the information is low-value.
- Paula may only add a student manually within capacity; to exceed it she raises the capacity first.
- 90 days after an exam is long enough for Paula to finish grading and any appeals; she exports the CSV if she needs the list longer.
- The existing outgoing email setup (Mailtrap in production, Mailpit locally) is reused.
