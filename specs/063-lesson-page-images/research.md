# Research: Lesson Page Images

## R1. Reuse the existing presentation `ImageService`?
**Decision**: No — new library in the `lessons` package.
**Rationale**: The existing service stores bytes on disk (`ImageFileStore`), caps at 2 MB, excludes GIF, trusts the client `Content-Type`, and its `images` table has no versioning, usage tracking or block FK. The owner explicitly wants DB storage. Sharing would couple two features and require reworking presentations.
**Alternatives**: Extend `images` with a `data` column and a flag — rejected: changes behavior of a shipped feature for no gain.

## R2. Where do image bytes live in the schema?
**Decision**: `lesson_images.data BYTEA NOT NULL` in the same Postgres.
**Rationale**: Owner requirement; included in backups; ≤ 5 MB rows are well within what `BYTEA` (TOAST) handles. Metadata queries must never `SELECT *` — repository uses explicit column lists so list/usage queries stay light.
**Alternatives**: Large Objects (`oid`) — more API complexity, manual cleanup; rejected for ≤ 5 MB files.

## R3. How to verify the file type (FR-003)?
**Decision**: `ImageTypeSniffer` checks magic bytes: JPEG `FF D8 FF`; PNG `89 50 4E 47 0D 0A 1A 0A`; GIF `GIF87a`/`GIF89a`; WebP `RIFF????WEBP`. The detected type becomes the stored `content_type`; the client's `Content-Type` and file extension are ignored.
**Rationale**: Cheap, dependency-free, defeats renamed files. We never decode pixels server-side, so decompression bombs and parser CVEs are not our surface (the browser decodes). SVG cannot pass the sniff.
**Alternatives**: `ImageIO.read` validation — adds decode cost/attack surface and lacks WebP support by default.

## R4. Serving bytes and cache correctness (FR-011, SC-004)
**Decision**: `GET /api/v1/lesson-images/{id}/content?v={version}`, public; response `Content-Type` = stored type, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`, `Cache-Control: public, max-age=31536000, immutable`, `ETag: "{id}-{version}"` (and 304 on `If-None-Match`). `version` is an integer bumped by every file replace; every URL the app builds includes it, so a replaced image gets a new URL and no stale copy can be shown, while unchanged images are never re-downloaded.
**Rationale**: Versioned URLs make "immutable" safe; no cache-purge needed. Requesting an old `v` still returns current bytes (harmless).
**Alternatives**: `no-cache` + ETag only — works but forces a revalidation round-trip per image per view.

## R5. Public vs. referenced-only access
**Decision**: Any library image is readable by anyone who knows its UUID (random v4, unguessable); no check that a published block references it.
**Rationale**: Spec Assumption: display is public like the lesson. A reference check adds a join per image request for no real confidentiality gain (the library is teaching material). Listing the library remains admin-only (FR-008).

## R6. Block model for IMAGE
**Decision**: `lesson_page_blocks.image_id UUID NULL REFERENCES lesson_images(id) ON DELETE RESTRICT`; `type` check → `('TEXT','IMAGE')`; row check `(type = 'IMAGE') = (image_id IS NOT NULL)`; `content` for IMAGE is `{"alt": "", "caption": ""}` (normalized: trimmed, ≤ 200 each, plain text, control chars removed).
**Rationale**: Alt/caption are per block (spec), picture is shared; FK makes "in use" and concurrent delete/pick safe at the DB (a pick of a just-deleted image fails the FK check → mapped to 404 `LESSON_IMAGE_NOT_FOUND`; a delete racing a pick fails RESTRICT → 409 `LESSON_IMAGE_IN_USE`). Block delete/page cascade never touches `lesson_images` (FR-012).
**Alternatives**: `imageId` inside JSONB — no integrity; separate `image_blocks` table — contradicts 062's "no new table per type".

## R7. Size/volume trade-off of DB storage
**Decision**: Accept DB storage with the 5 MB cap and reuse via the library (no duplicates by design). No server-side resize/compression.
**Rationale**: Owner decision; one teacher; backups grow with images. **Tripwire**: if the library exceeds ~1 GB, revisit (client-side downscale on upload, or move bytes to object storage behind the same endpoint — the public URL contract would not change).

## R8. Library list and previews
**Decision**: `GET /api/v1/admin/lesson-images?page=N` returns 24 items newest first, metadata + `usageCount` (`LEFT JOIN … count` on `image_id`), no bytes. Previews are `<img loading="lazy">` on the same bytes endpoint. No thumbnails generated.
**Rationale**: Simplest thing that keeps the picker responsive (spec edge case); thumbnails would need WebP-capable decoding. Pagination clamps leniently like other admin lists.

## R9. Upload-and-add as two calls
**Decision**: The builder uploads (`POST /admin/lesson-images`) then creates the block (`POST …/blocks` with `imageId`). If the second call fails (limit reached), the image simply remains in the library.
**Rationale**: Keeps endpoints single-purpose and the library authoritative; FR-013 is about a failed *upload* leaving nothing behind, which holds (validation happens before any insert). The 30-block limit is also checked in the UI before upload.

## R10. Multipart size handling
**Decision**: Keep the global 50 MB multipart ceiling; enforce 5 MB in `LessonImageService` before touching the DB (`file.getSize()` and the byte length). Over-limit → `422 VALIDATION_ERROR`-style `INVALID_LESSON_IMAGE` with the limit in the message.
**Rationale**: No config change affecting other upload features (audio, presentations).

## R11. Layout stability
**Decision**: No stored dimensions; `<img>` is `max-w-full h-auto mx-auto` (natural size, centered, never upscaled), `loading="lazy"`, `decoding="async"`. Content may shift as images load.
**Rationale**: Per Clarification (natural size). Storing width/height would need header parsing for four formats; deferred unless layout shift proves annoying.
