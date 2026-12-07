# Research: University Exam Registration Zone

The spec has no open `NEEDS CLARIFICATION` items. These are the technical decisions behind the plan.

## R1 — Capacity enforcement (FR-008, SC-002)

- **Decision**: Every operation that takes a seat (public register, admin add, student move) runs in one transaction that first does `SELECT … FROM exam_slots WHERE id = :id FOR UPDATE`. It then counts registrations for the slot and inserts only if `count < capacity`. A move locks both slots in ascending id order to avoid deadlocks. Capacity edits lock the slot the same way before comparing with the count.
- **Rationale**: Postgres row locks serialize competing writers on the same slot. Throughput is irrelevant at this scale, and the code is simple to read and test.
- **Alternatives**: a `seats_taken` counter with `UPDATE … WHERE seats_taken < capacity` (atomic, but a second source of truth to keep in sync on delete/move); `SERIALIZABLE` isolation (needs retry loops); an application-level `synchronized` block (breaks with more than one instance).

## R2 — One upcoming seat per email (FR-010)

- **Decision**: Store `email` lower-cased and trimmed. In the same transaction, before the existence check, take `pg_advisory_xact_lock(hashtextextended('exam-email:' || :email, 0))`. Then check `EXISTS (registration with that email in a slot whose starts_at > now())`.
- **Rationale**: "Upcoming" depends on `now()`, so a partial unique index cannot express it, because index predicates must be immutable. A plain `UNIQUE(email)` would block a student from re-sitting within the 90-day retention window. The advisory lock makes concurrent same-email submissions (double click, two tabs, two slots) serialize, and it is released automatically at commit.
- **Alternatives**: `UNIQUE(email)` (wrong semantics, see above); a trigger (harder to test and read).
- **Lock order**: email lock first, then slot lock(s), always, to avoid deadlocks.

## R3 — Personal management link (FR-011)

- **Decision**: Generate 32 random bytes (`SecureRandom`) encoded as base64url (43 chars) per registration and store it as is in `exam_registrations.manage_token` (`UNIQUE`). It appears only in emails, as `${app.frontend.base-url}/examenes/gestionar/{token}`, and never in any admin or public listing.
- **Rationale**: 256 bits of entropy makes guessing infeasible, so no rate limit is needed on lookups. Storing it raw (instead of a hash) lets later emails (slot changed, FR-016) repeat the link.
- **Alternative rejected**: store only a SHA-256 hash. That protects links if the database leaks, but such a leak already exposes the names and emails, and the link only controls that person's own seat. It would also make FR-016's "include that link" impossible.
- **Token after a move**: unchanged (spec: "The link stays the same after a move").
- **Inactive states**: a cancelled or removed registration is deleted, so its token returns 404 and the page shows "no longer active". If the slot has started, the response includes `active: false` with the details and no actions are offered.

## R4 — Rate limiting (FR-012)

- **Decision**: Add `ExamRegistrationRateLimiter`, the same in-memory sliding window as `LoginRateLimiter`. It applies to `POST /exams/registrations` and `POST /exams/registrations/{token}/move`. Over the limit, it throws the existing `RateLimitException`, which becomes 429 `RATE_LIMIT_EXCEEDED`.
  - **Configurable**: `app.exams.rate-limit.max-attempts` (default 10) and `app.exams.rate-limit.window` (default `PT1H`), so tests and operations can tune them.
  - **Test reset**: `reset()` clears all state. Exam integration tests call it in `@BeforeEach`, because the limiter is a singleton shared across the whole Spring test context.
  - **Bounded memory**: an IP's entry is removed once its window holds no timestamps, so an open public page can't grow the map without limit.
- **Client IP (security)**: the client's own `X-Forwarded-For` value MUST NOT be trusted: a client can put anything there, which would bypass the limit. Set `server.forward-headers-strategy: native` in `application.yaml`, so the embedded Tomcat applies `RemoteIpValve`. It only honours `X-Forwarded-For` from trusted internal proxy addresses and takes the right-most untrusted entry. The new `config/ClientIp` helper then simply returns `request.getRemoteAddr()`. `AuthController`'s private `getClientIp` (which trusts the first entry) is replaced by the same helper, which also hardens the login limiter. **Deployment dependency**: the reverse proxy in front of the back-end must append (not pass through) `X-Forwarded-For`. If the proxy is not on a private/loopback address, configure `server.tomcat.remoteip.internal-proxies`.
- **Rationale**: This reuses a proven pattern without a new dependency. It is single-instance and in-memory, which matches the current deployment.

## R5 — Times and time zone (FR-025)

- **Decision**: `exam_slots.starts_at` is a `timestamptz`. The admin API accepts `date` (`YYYY-MM-DD`) + `time` (`HH:mm`) interpreted in `SchedulingProperties.teacherTimezone` (`Europe/Bucharest`). Every response returns the same local `date` + `time` (plus `startsAt` ISO instant for sorting), so the front-end displays the strings as given and never converts them in the browser.
- **Rationale**: Exams are in a physical classroom in Romania, so local wall-clock time is the truth. Doing the conversion server-side avoids browser time-zone bugs and handles DST correctly.
- **Validation**: creating a slot, or moving a slot's time, into the past → 422 `VALIDATION_ERROR`.

## R6 — Emails (FR-006, FR-007, FR-016, FR-017, FR-020)

- **Decision**: `ExamEmailService` sends plain-text Spanish emails with `SimpleMailMessage`, gated by `app.mail.enabled` and logged-and-swallowed (same pattern as `TestimonialEmailService`). Services are `@Transactional`, and every send is registered with `TransactionSynchronization.afterCommit` (as with homework emails), so a rolled-back registration never emails.
- **Templates**: confirmation (register, admin add, student move); slot changed (date/time/classroom edit with registrations); slot cancelled (admin delete); registration cancelled (student cancel or admin remove). Each confirmation or change email contains the management link.
- **Bulk sends** (slot edited or deleted with N registrations): collect the recipients in the transaction and send them one by one after commit. A failure for one recipient doesn't stop the others.

## R7 — Purge (FR-022a)

- **Decision**: `ExamPurgeScheduler` uses `@Scheduled(cron = "0 30 3 * * *", zone = "Europe/Bucharest")` to delete `exam_slots` whose local date is ≤ today − 90 days. Registrations go with them through `ON DELETE CASCADE`. No emails. The admin list computes `purgeOn = slot local date + 90 days` for past slots.
- **Rationale**: A daily cadence is enough, and `@EnableScheduling` is already on.

## R8 — Hiding the page (FR-001, FR-002)

- **Decision**: no link anywhere in the site. Add `Disallow: /examenes` to `robots[.]txt.ts`, leave it out of `sitemap[.]xml.ts`, and add `<meta name="robots" content="noindex, nofollow">` in both routes' `head()`. The management page also sets `referrer: no-referrer` so the token doesn't leak through any outbound link.

## R9 — Language (FR-026)

- **Decision**: use i18next keys under `exams.*` like the rest of the site (only `es` is exposed today). Add the keys to `es.ts`. Because `ro.ts`/`en.ts` are typed against `esDict`, they get the same Spanish strings rather than translations, to honour "Spanish only". Admin-tab strings follow the same rule.

## R10 — Admin CSV export (FR-022)

- **Decision**: `GET /api/v1/admin/exams/slots/{id}/registrations.csv` returns UTF-8 **with BOM** (so Excel shows diacritics), `;`-separated (the Romanian/Spanish Excel locale default), with columns `Apellido;Nombre;Email;Fecha de inscripción`, sorted by last name. Field values are quoted and cells starting with `= + - @` are prefixed with `'` to block CSV formula injection, since names come from anonymous input.

## R11 — Public data exposure (FR-004, SC-004)

- **Decision**: public slot DTOs carry only `id, date, time, classroom, capacity, seatsLeft`. The duplicate-email error is generic. The management endpoint returns only the token owner's own fields. Integration tests assert the public JSON contains none of the seeded names or emails.
