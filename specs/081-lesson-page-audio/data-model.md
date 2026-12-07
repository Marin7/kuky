# Data Model: Audio on Lesson Page Buttons and Flip Cards

**Feature**: `081-lesson-page-audio` | **Migration**: `V60__lesson_audio.sql` | **Research**: [research.md](./research.md)

## 1. `lesson_audio` (new) — the shared audio library

| Column | Type | Rules |
|--------|------|-------|
| `id` | `UUID` PK | `DEFAULT gen_random_uuid()` |
| `name` | `VARCHAR(100)` NOT NULL | Shown in the library and editors. Defaults to the upload's file name without extension (sanitized, cut to 100; `"audio"` if empty). Editable: 1–100 chars, trimmed, control characters removed. |
| `file_name` | `VARCHAR(255)` NOT NULL | Original file name, sanitized like images (`LessonImageService.sanitizeName` rules). Updated on replace. |
| `content_type` | `VARCHAR(20)` NOT NULL | `CHECK IN ('audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav')` — always from `AudioTypeSniffer`, never the client. |
| `byte_size` | `INT` NOT NULL | `CHECK BETWEEN 1 AND 10485760` (10 MB). |
| `duration_ms` | `INT` NULL | Browser-measured, display only; stored only if 1..3 600 000, else `NULL`. |
| `data` | `BYTEA` NOT NULL | Selected **only** by `LessonAudioRepository.findFile`. |
| `version` | `INT` NOT NULL DEFAULT 1 | `+1` on every file replacement (not on rename). Part of the public URL. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` NOT NULL DEFAULT `now()` | |

Index: `lesson_audio_created_idx (created_at DESC)` for the newest-first list.

Derived (never stored): `usage_count` = number of distinct blocks (draft ∪ published, each block id once) with `audio_id = id`.

### Lifecycle

```
upload ──► stored (version 1)
   │  rename ──► same version
   │  replace file ──► version + 1 (every block's audioVersion follows)
   └─ delete ──► refused (409 LESSON_AUDIO_IN_USE) while usage_count > 0
              └─► removed when unused (FK RESTRICT also guards races)
```

## 2. Block columns (changed)

On **both** `lesson_page_blocks` (draft) and `lesson_page_published_blocks` (published):

| Column | Type | Rules |
|--------|------|-------|
| `audio_id` | `UUID` NULL | `REFERENCES lesson_audio(id) ON DELETE RESTRICT`; partial index `WHERE audio_id IS NOT NULL`. |

Draft table only: `CONSTRAINT lesson_page_blocks_audio_type_check CHECK (audio_id IS NULL OR type IN ('BUTTON','FLIP_CARD'))` (the published mirror has no type checks, as before).

`PageBlockRepository.BLOCK_COLUMNS` gains `audio_id`, so `copyDraftToPublished` / `copyPublishedToDraft` carry it (draft/publish, FR-005). The block select joins `lesson_audio a ON a.id = b.audio_id` for `a.version` (never `data`).

Deleting a block, group, page or lesson removes the reference only (the clip stays in the library — FR-004).

## 3. `PageBlock` record (changed)

Adds `UUID audioId, Integer audioVersion`. `viewContent()` (used by admin, preview **and** `publicContent()` for BUTTON/FLIP_CARD) adds to the returned content, when `audioId != null`:

```json
{ "audioId": "<uuid>", "audioVersion": 3 }
```

Nothing about audio is secret, so public content carries it.

## 4. Block content (API shape, changed)

BUTTON request content: `{label, color, size, audioId?}`; FLIP_CARD request content: `{front, back, color, size, audioId?}`.

| Input `audioId` | Result |
|-----------------|--------|
| absent or `null` | block has no audio (`audio_id = NULL`) — removing audio is just saving without it |
| valid UUID string of an existing clip | stored in `audio_id` |
| valid UUID, no such clip | `404 LESSON_AUDIO_NOT_FOUND`, nothing saved |
| not a UUID string | `422 VALIDATION_ERROR` |

A pure helper `BlockAudio.idOf(content)` (unit-tested in `BlockAudioTest`) reads `audioId` for BUTTON / FLIP_CARD before normalizing; the existing whitelist normalizers (`ButtonContent`, `FlipCardContent`, and every other type's) already drop the key, so the JSONB never contains it and the normalizers stay unchanged. Completeness of a flip card (`FlipCardContent.isComplete`) is **unchanged** — audio never makes a card complete (clarification Q4).

## 5. Library metadata (API)

`LessonAudio` (record, never bytes): `id, name, fileName, contentType, byteSize, durationMs (nullable), version, usageCount, createdAt, updatedAt`.

`LessonAudioFile` (public content endpoint only): `contentType, version, data`.

## 6. Visitor-side state (front-end only, never stored)

`PageAudioProvider` per shown page:

| Field | Meaning | Reset |
|-------|---------|-------|
| `muted: boolean` | audio off for this page | `false` whenever a page is shown (provider keyed by page id) |
| `playingKey: string \| null` | block id whose clip is playing | cleared on `ended`, `error`, stop, mute, unmount |
| `failedKey: string \| null` | block whose last play failed | cleared after ~2 s or on next play |

At most one `HTMLAudioElement` per provider → at most one clip audible.

## 7. Validation summary (server)

| Rule | Error |
|------|-------|
| upload/replace: no file, empty, unreadable | `422 INVALID_LESSON_AUDIO` |
| > 10 MB | `422 INVALID_LESSON_AUDIO` ("El audio supera el tamaño máximo de 10 MB.") |
| not MP3/AAC/M4A/OGG/WAV by content | `422 INVALID_LESSON_AUDIO` |
| rename: blank or > 100 after trim | `400 VALIDATION_ERROR` (bean validation on the body) |
| unknown clip id (any endpoint) | `404 LESSON_AUDIO_NOT_FOUND` |
| delete while used (draft or published) | `409 LESSON_AUDIO_IN_USE`, message names ≤ 5 "lesson › page" |
| `audioId` malformed in block content | `422 VALIDATION_ERROR` |
