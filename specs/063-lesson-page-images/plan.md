# Implementation Plan: Lesson Page Images

**Branch**: `063-lesson-page-images` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/063-lesson-page-images/spec.md`

## Summary

Add an **IMAGE block type** to the content-block stack of spec 062, backed by a **shared image library stored in PostgreSQL**. The teacher adds an image block from the page builder by uploading a file or picking from a library dialog (the dialog is also where images are replaced or deleted). Visitors see the image in its block position on `/lecciones/{id}`, centered at natural size and never wider than the text column.

Approach:

- **New table `lesson_images`** (`BYTEA data`, content type, size, original file name, `version`) — the library. It is deliberately **not** the existing presentation `images` table/`ImageService`: that one keeps bytes on disk, allows 2 MB and no GIF, and belongs to another feature.
- **`lesson_page_blocks` gains a nullable `image_id` FK → `lesson_images(id) ON DELETE RESTRICT`**, and the `type` check widens to `('TEXT','IMAGE')`. The foreign key gives, for free and race-free, "a block can never lose its picture" (FR-017), usage counts, and the cleanly refused concurrent pick/delete. The block's `content` JSONB keeps only `{alt, caption}` (per-block, per spec).
- **Types verified by magic bytes** (JPEG/PNG/GIF/WebP), never by file name or the client-supplied content type; SVG impossible by construction. No server-side decoding, so no image-parser attack surface.
- **Public bytes endpoint** `GET /api/v1/lesson-images/{id}/content?v={version}` (unauthenticated), served with `Content-Type` from the verified type, `nosniff`, and `Cache-Control: public, max-age=31536000, immutable`. Because `version` is part of the URL and changes on replace, browsers reuse unchanged images and never see a stale one (FR-011).
- **Existing public view endpoint stays the single source for page content**: image blocks arrive inside `GET /api/v1/lessons/{id}` as `content: {imageId, version, alt, caption}` — no extra request to render the layout, and the `<img>` URL is built client-side.
- **Admin endpoints** under the already-protected `/api/v1/admin/**`. The library list returns metadata only (never `data`) and is paginated; previews use the same bytes endpoint with `loading="lazy"`.
- **Front-end**: `lib/lessonImages.ts` (API + URL builder), `ImageLibraryDialog` (pick / upload / replace / delete), `ImageBlockEditor` (alt, caption, change image), and an `IMAGE` branch in `BlockRenderer`. No new dependency.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: existing only — Spring Boot 3.5 (multipart already enabled, 50 MB ceiling in `application.yaml`), NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Router, Tailwind 4, Shadcn UI, react-i18next. **No new dependency.**

**Storage**: PostgreSQL 18 — `V40__lesson_images.sql`: new table `lesson_images`; `lesson_page_blocks` + `image_id`, widened `type` check

**Testing**: pure unit test `ImageTypeSnifferTest` (runs locally, no DB); `LessonImageIntegrationTest` (CI against Postgres, skipped locally per CLAUDE.md) covering upload/validation/replace/delete-in-use/block lifecycle/public view/auth; manual browser verification of the builder and the public page (constitution workflow rule)

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: A page with 30 image blocks becomes readable without waiting for any image (text and layout come from the lesson JSON; `<img loading="lazy" decoding="async">`); repeat visits hit the browser cache (immutable, versioned URL). Library list query reads metadata only.

**Constraints**: ≤ 5 MB per image (FR-004); JPEG/PNG/WebP/GIF by content (FR-003); shared 30-block page limit (FR-002); alt ≤ 200, caption ≤ 200 (FR-007); admin-only writes and library browsing (FR-008); public byte reads (FR-009); delete refused while referenced (FR-017); pages without images unchanged (FR-014).

**Scale/Scope**: One teacher; a library of up to a few hundred images (≤ 5 MB each → low single-digit GB worst case, realistic far less). Library pagination (24/page) is the tripwire for growth; see research R7 for the DB-size trade-off the owner accepted.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new dependency, no image decoding/resizing/thumbnailing, no CDN, no folders/tags/search; one table, one column, one block type value. Pagination and the FK are the minimum that make the library correct and usable. |
| II. Component-Driven UI | Pass. New named components (`ImageLibraryDialog`, `ImageBlockEditor`, `ImageBlockView`) built from Shadcn primitives. |
| III. Evolution-Ready Architecture | Pass. All API calls and the image-URL builder live in `front-end/src/lib/lessonImages.ts`/`pageBlocks.ts`; the block `type` discriminator from 062 is the extension seam used. |
| Development Workflow | Builder and public page will be verified in a running browser before completion. |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/063-lesson-page-images/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
back-end/
├── src/main/resources/db/migration/V40__lesson_images.sql                      (new)
├── src/main/java/com/kuky/backend/
│   ├── lessons/
│   │   ├── controller/{LessonImageAdminController, LessonImageController}.java (new: admin / public bytes)
│   │   │   └── PageBlockAdminController.java        (no change: create/update bodies extended below)
│   │   ├── dto/{LessonImageResponse, LessonImagePageResponse}.java            (new)
│   │   │   ├── CreatePageBlockRequest.java          (+ optional imageId)
│   │   │   └── UpdatePageBlockRequest.java          (+ optional imageId)
│   │   ├── exception/{LessonImageNotFoundException, LessonImageInUseException,
│   │   │              InvalidLessonImageException}.java                         (new)
│   │   ├── model/{LessonImage, LessonImageFile}.java                           (new)
│   │   │   └── PageBlock.java                       (+ imageId, imageVersion)
│   │   ├── repository/LessonImageRepository.java                               (new)
│   │   │   └── PageBlockRepository.java             (+ image_id, join version)
│   │   ├── service/{LessonImageService, ImageTypeSniffer}.java                 (new)
│   │   │   ├── PageBlockService.java                (IMAGE create/update/swap, alt/caption)
│   │   │   └── LessonPageService.java               (public mapping of IMAGE blocks)
│   └── config/{SecurityConfig, GlobalExceptionHandler}.java  (+ public matcher, +3 handlers)
└── src/test/java/com/kuky/backend/lessons/
    ├── ImageTypeSnifferTest.java                                               (new, pure unit)
    └── LessonImageIntegrationTest.java                                         (new)

front-end/src/
├── lib/lessonImages.ts                                  (new: types, limits, API, URL builder)
├── lib/pageBlocks.ts                                    (IMAGE block types, create/update calls)
├── components/lessons/BlockRenderer.tsx                 (+ IMAGE → ImageBlockView)
├── components/lessons/ImageBlockView.tsx               (new, public)
├── components/admin/lessons/{ImageLibraryDialog, ImageBlockEditor}.tsx (new)
├── components/admin/lessons/PageContentEditor.tsx       (+ "Add image", IMAGE rows, edit/swap)
└── i18n/locales/{es,en,ro}.ts                           (new strings)
```

**Structure Decision**: Library and image blocks live in the existing `lessons` package (same lifecycle owner as blocks; public reads already open there). The library is not a new top-level package because nothing outside lesson pages uses it yet.

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|----------|-----------|--------------------------------------|
| `image_id` FK column on blocks (besides JSONB content) | FR-017 + concurrent pick/delete safety need referential integrity | Storing `imageId` inside JSONB cannot be FK-enforced; the app would have to re-implement locking and could orphan blocks. |
| Paginated library list | A flat unpaginated list of up to hundreds of image rows plus lazy previews degrades the picker (spec edge case) | Full list is simpler but unbounded; 24/page is a few lines. |
