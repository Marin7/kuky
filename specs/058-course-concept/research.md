# Research: Course Concept

## 1. Serving course icons publicly
- **Decision**: New public endpoint `GET /api/v1/courses/{id}/icon` backed by `ImageService.find`; `SecurityConfig` adds `permitAll` for `GET /api/v1/courses` and `/api/v1/courses/**`.
- **Rationale**: `ImageController` (`/api/v1/images/{id}`) falls under `anyRequest().authenticated()` and is documented as share-gated; signed-out visitors could not see icons. Opening that endpoint would expose every uploaded image (presentation slides, activity photos).
- **Alternatives**: Make `/api/v1/images/**` public (rejected: leaks unrelated images); embed icon as base64 in JSON (rejected: bloats list responses, uncacheable); static files in the front-end (rejected: teacher must upload at runtime).

## 2. Icon storage
- **Decision**: Reuse `ImageService.store` (JPG/PNG/WEBP, ≤ 2 MB) and the `images` table; `courses.icon_image_id UUID NOT NULL REFERENCES images(id)`.
- **Rationale**: Existing validation, disk store and error messages (`InvalidImageException`) already match FR-004. No new storage code.
- **Alternatives**: SVG support (rejected: XSS surface, not supported by `images` CHECK constraint); separate icon table (rejected: duplication).
- **Orphans**: on replace/delete the service deletes the old image row and file (`ImageFileStore.deleteQuietly`); a failure to delete the file is logged, never fails the request.

## 3. Request format for create/update
- **Decision**: `multipart/form-data` with `name` (text) and `icon` (file; required on create, optional on update).
- **Rationale**: One atomic call; avoids the two-step upload→attach state where an uploaded image is orphaned if the course save fails. Multipart is already enabled (`application.yaml`).
- **Alternatives**: Reuse `POST /admin/images` then send `iconImageId` (rejected: orphan risk, two requests).

## 4. Name uniqueness
- **Decision**: Trim in service; unique index on `lower(name)` after trim stored; max length 40 chars.
- **Rationale**: Satisfies FR-002/FR-003; DB index is the safety net for races. Mirrors project habit of DB-level guarantees (see `bookings_no_overlap`).
- **Alternatives**: App-only check (rejected: race).

## 5. Ordering
- **Decision**: `display_order INT`; new courses appended (`max+1`); `PUT /admin/courses/order` takes the full id list and rewrites orders in one transaction; unknown/missing ids → 422.
- **Alternatives**: drag-and-drop with fractional ranks (rejected: over-engineered for ≤10 rows); up/down buttons in UI calling the same endpoint (chosen UI — simple, accessible).

## 6. Delete guard for future units
- **Decision**: `CourseService.delete` calls a private `courseHasUnits(id)` returning `false` today, throwing `CourseHasUnitsException` (409 `COURSE_HAS_UNITS`) when true. The unit feature replaces the body with a real query and adds the FK `ON DELETE RESTRICT`.
- **Rationale**: Honors the clarified FR-007a without creating unit tables (YAGNI, Constitution I). `V34` just removed the old unit tables, so there is nothing to join today.
- **Alternatives**: Add a stub `units` table now (rejected: unit shape unknown).

## 7. Public pages & SSR
- **Decision**: `/cursos` and `/cursos/$courseId` are public routes; data loaded in route loaders or `useEffect` via `lib/courses.ts` (follow how `TestimonialsSection` loads public data). Detail for unknown id shows "not found" state (FR/US2 scenario 6).
- **Header strip**: fetched once in `SiteHeader` via the same service; fails silently (renders nothing) so a courses outage never breaks navigation.

## 8. Localization
- **Decision**: UI strings through existing i18next locales (`es` primary). Course names are teacher data, not translated.
