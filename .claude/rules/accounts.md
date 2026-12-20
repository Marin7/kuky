---
paths:
  - "back-end/**/{testimonials,preferences,notification}/**"
  - "front-end/src/components/{account,auth}/**"
  - "front-end/src/components/TestimonialsSection.tsx"
  - "front-end/src/lib/{testimonials,emailPreferences}.ts"
  - "front-end/src/routes/cuenta.tsx"
---

# Testimonials and email preferences

- **Testimonials**: own top-level `testimonials` package (not nested under `learning`, since reads are public). One row per student (`UNIQUE(user_id)` on `testimonials`) — resubmitting is an upsert that resets `status` to `PENDING`, never a second row. Status lifecycle `PENDING → APPROVED|REJECTED`, `APPROVED ⇄ UNPUBLISHED`. `student_name` is a snapshot captured at submit time (not a live join), so it survives account renames/deletion. `GET /api/v1/testimonials` is public and returns `APPROVED` only; submission/own-status require `STUDENT`/`ADMIN`; review/curation lives under the existing `/api/v1/admin/**` matcher.
- **Email preferences**: opt-in only, one boolean column per option on `users` (today just `email_on_homework_assigned`, `NOT NULL DEFAULT false` — default-off is a property of the migration, never a backfill). Own-account only: `GET`/`PUT /api/v1/me/email-preferences[/{type}]` (`preferences` package) resolves the account from the JWT principal, so there is no path parameter a teacher could supply and deliberately no admin counterpart. **Must not** live under `/api/v1/auth/**`, which is `permitAll()`. The `GET` returns every `EmailPreferenceType` constant with its value so the client renders the server's list rather than a hardcoded one. Sending: both grant call sites (`HomeworkAdminService.create`/`setAssignees`) funnel through `HomeworkTargetRepository.addTargets`, whose `ON CONFLICT DO NOTHING RETURNING user_id` reports exactly the students the homework is genuinely new to — so re-saving an unchanged assignment emails nobody. Each service method accumulates those into one `NewHomeworkGrants` and flushes it **once after the loop** (`HomeworkAssignmentEmailService`), giving one email per teacher action listing everything new, never one per homework. Both services are class-level `@Transactional`, so the send is deferred to `afterCommit` — a rollback must not leave students told about homework that no longer exists — and each recipient's send is logged-and-swallowed so it can never fail the assignment.
