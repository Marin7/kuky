# Research: Audio on Lesson Page Buttons and Flip Cards

**Feature**: `081-lesson-page-audio` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

Every decision below reuses an existing pattern of the codebase where one exists (the picture library of spec 063, the flip card image columns of spec 080, the draft/publish copy of spec 079).

---

## R1 — Where the recordings live

**Decision**: A new shared library table `lesson_audio`, bytes in Postgres `BYTEA`, mirroring `lesson_images` (V40): `id`, `name`, `file_name`, `content_type`, `byte_size`, `duration_ms`, `data`, `version`, timestamps. Max 10 MB per clip (`CHECK`), list queries never select `data` (only `findFile` does).

**Rationale**: Identical operational model to pictures — covered by DB backups, no disk path, no second storage to deploy. 10 MB × a few hundred clips stays in the low GB range, fine for Postgres. The existing multipart limit (`spring.servlet.multipart.max-file-size: 50MB`) already allows it.

**Alternatives considered**:
- *Disk storage* (like the older presentation `images`): a second backup path and a volume to manage in production; rejected for the same reasons spec 063 rejected it.
- *Reusing `lesson_images` with an audio type*: mixes two media in one picker/usage model, and its type/size checks would have to loosen; rejected.
- *Object storage (S3)*: new infrastructure, against Simplicity First.

## R2 — Accepted formats and type detection

**Decision**: `AudioTypeSniffer` (pure, unit-tested) detects the type from the leading bytes; the file name and the client `Content-Type` are ignored:

| Format | Signature | Stored type |
|--------|-----------|-------------|
| MP3 with ID3 tag | `ID3` at 0 | `audio/mpeg` |
| MP3 bare frames | `0xFF`, then `(b1 & 0xE0) == 0xE0` and layer bits `(b1 & 0x06) != 0` | `audio/mpeg` |
| AAC (ADTS) | `0xFF`, `(b1 & 0xF6) == 0xF0` (layer bits `00`) | `audio/aac` |
| M4A / MP4 audio | `ftyp` at offset 4, major brand in {`M4A `, `M4B `, `mp42`, `isom`, `iso2`, `mp41`, `dash`} | `audio/mp4` |
| Ogg (Vorbis/Opus) | `OggS` at 0 | `audio/ogg` |
| WAV | `RIFF` at 0 and `WAVE` at 8 | `audio/wav` |

Anything else → `422 INVALID_LESSON_AUDIO` ("Formato no permitido. Usa MP3, M4A, OGG o WAV."). The upload hint recommends **MP3** because it plays everywhere.

**Rationale**: Same "safe by construction" approach as `ImageTypeSniffer`; the served `Content-Type` always matches the real bytes and nothing executable (HTML/SVG) can be served from the audio URL. Browser support: MP3/AAC/M4A/WAV play in all current browsers; Ogg plays in all current desktop browsers and Safari 17+ — acceptable, the hint steers the teacher to MP3.

**Alternatives considered**: Server-side transcoding to one format (ffmpeg) — a heavy native dependency for a one-teacher site; rejected. Accepting WebM — rarely what a teacher has, and its EBML signature also matches video; left out (easy to add later).

## R3 — Clip duration

**Decision**: The **browser measures** the duration before upload (`new Audio(objectUrl)` → `loadedmetadata` → `duration`) and sends it as an optional `durationMs` form field. The server stores it only if `1 ≤ durationMs ≤ 3 600 000`, otherwise `NULL` (shown as "—"). It is display-only and never trusted for anything else. Replacing the file sends a new value.

**Rationale**: Parsing duration server-side would need per-format parsers (VBR MP3 needs a full frame scan) or a library; the value is only shown in the teacher's library list. A wrong value harms nothing.

**Alternatives considered**: A Java audio metadata library (e.g. jaudiotagger) — a new dependency for one label; rejected. Not showing duration — the spec lists it (US3 scenario 1) and it helps the teacher pick the right clip.

## R4 — Serving recordings (Range requests, caching)

**Decision**: Public `GET /api/v1/lesson-audio/{id}/content?v={version}` (opened in `SecurityConfig` next to the image rule) returns `ResponseEntity<Resource>` with a `ByteArrayResource`. Spring MVC's `HttpEntityMethodProcessor` then answers `Range` requests with **206 Partial Content** (`ResourceRegion`) automatically, and plain requests with 200 + `Accept-Ranges: bytes`. Headers as for images: `Cache-Control: public, max-age=365d, immutable`, `ETag "{id}-{version}"` with 304 on `If-None-Match`, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`.

**Rationale**: Safari/iOS refuse to play `<audio>` from a server that does not honour byte ranges, and all browsers use ranges for seeking. The version in the URL makes immutable caching safe (FR-016, SC-006), exactly like images.

**Alternatives considered**: Returning `byte[]` like the image endpoint — no Range support, breaks Safari; rejected. Hand-written Range parsing — unnecessary, Spring does it.

**Note**: each range request reads the clip's full bytes from the database (≤ 10 MB). Acceptable at this site's scale; with immutable caching the browser rarely asks twice.

## R5 — Attaching a clip to a block

**Decision**: An **FK column** `audio_id UUID REFERENCES lesson_audio(id) ON DELETE RESTRICT` on both `lesson_page_blocks` and `lesson_page_published_blocks`, added to `PageBlockRepository.BLOCK_COLUMNS` so publish/discard copy it. On the draft table `CHECK (audio_id IS NULL OR type IN ('BUTTON','FLIP_CARD'))`. In the API the id travels **inside the block content**: request content may carry `audioId` (string or `null`/absent = no audio); a pure helper `BlockAudio.idOf(content)` reads it for BUTTON/FLIP_CARD (malformed → 422), while the unchanged whitelist normalizers (`ButtonContent` / `FlipCardContent`) keep it out of the JSONB; `PageBlockService` verifies it exists (404 `LESSON_AUDIO_NOT_FOUND`) and stores it with `PageBlockRepository.setAudio`. Response content (`viewContent()`, so admin, preview and public) adds `audioId` + `audioVersion` when set. Content of other block types never carries it (their whitelist normalizers drop it).

**Rationale**: Same as the flip-card pictures of spec 080 — the FK makes "in use cannot be deleted" a database guarantee for both versions of a page (FR-003), and keeping the id in content lets the existing create/update endpoints and editors save it "with the rest of the block" (FR-004) with no new endpoint. An update without `audioId` removes the audio, consistent with full-content replacement.

**Alternatives considered**: Id stored only in JSONB — no RESTRICT protection, usage queries would scan JSON; rejected. A join table `block_audio` — more moving parts for a 0..1 relation; rejected. A top-level `audioId` request field like `imageId` — would need a second "clear" signal and differs from how the flip card carries its pictures; rejected.

## R6 — Usage, replace and delete

**Decision**: `LessonAudioRepository` mirrors `LessonImageRepository`: `usage_count` and `findUsages(id, 5)` UNION draft and published tables on `audio_id` ("lesson › page", each page once). Delete: check usages → `409 LESSON_AUDIO_IN_USE` naming up to 5 places; a `DataIntegrityViolationException` race is mapped the same way. Replace file (`PUT …/{id}/file`) bumps `version`; every block's response then carries the new `audioVersion`, so the URL changes. Rename: `PUT /admin/lesson-audio/{id}` with `{name}` (1–100 chars, trimmed, control characters removed).

**Rationale**: Proven pattern; FR-001 / FR-003 / US3 scenarios 3–5.

## R7 — One player per page, mute state and page reset

**Decision**: A page-level React context `PageAudioProvider` (`components/lessons/PageAudioContext.tsx`) owns **one** lazily created `HTMLAudioElement` and the state `{ muted, playingKey, failedKey }`, exposing:
- `toggle(key, url)` — buttons: if `key` is playing → pause & clear (US1 scenario 5); else stop whatever plays, set `src`, `currentTime = 0`, `play()`.
- `play(key, url)` — flip cards: always (re)start from the beginning (FR-007).
- `stop()`, `setMuted(bool)` — muting pauses at once (FR-012) and makes `toggle`/`play` no-ops.
- `useAudioState(key)` → `{ hasProvider, playing, failed, muted }` for marks.

`play()` is called synchronously inside the click handler (iOS/Safari user-gesture rule; FR-009 — nothing autoplays). `ended`/`error` events clear `playingKey`; `error` (or a rejected `play()` promise other than `AbortError`) sets `failedKey` for ~2 s (edge case "fails to load"). On unmount the provider pauses and drops the source (FR-008: leaving the page stops audio).

The lesson route mounts the provider **around the title line and the page**, keyed by the shown page id, so every page and every revisit/reload starts unmuted (FR-013) and a page change unmounts it (stopping audio). Outside a provider (e.g. a builder block card) buttons and cards stay silent — the builder uses its own provider for previews.

**Rationale**: A single element guarantees "at most one clip" (FR-008, SC-004) without coordination, uses no dependency, and the keyed provider gives the clarified per-page mute for free.

**Alternatives considered**: One `<audio>` per element — needs cross-element stopping and multiplies downloads; rejected. Web Audio API — decoding/buffering code for no benefit; rejected. Howler.js — dependency not needed; rejected.

## R8 — Which existing views get audio

**Decision**: A pure helper `audioOf(content)` → `{url, key}` | null (`lib/lessonAudio.ts`) and a small `useBlockAudio(blockId, content)` hook give every place that renders a BUTTON or FLIP_CARD the same behaviour:

| View | Trigger | Rule |
|------|---------|------|
| `ButtonBlockView` (plain, inert button) | click | `toggle` |
| `LinkedButton` (activity answer, `BlockRenderer.tsx`) | click (only when not disabled) | `toggle` + existing check |
| `LinkedItemButton` (drag-and-drop item) | click / keyboard select, not drag | `toggle` + existing select |
| `MatchingItem` rendering a BUTTON | activate | `toggle` + existing select/pair |
| `FlipCardBlockView` | every turn | `play` + existing flip |

Each shows an `AudioMark` (lucide `Volume2`; animated bars/pulse while playing, `motion-reduce` static; `VolumeX`-style "failed" hint) and adds the localized "con audio" to its accessible name (FR-010, FR-017). Disabled controls never play (they receive no click).

**Rationale**: The spec requires audio "in addition to, never instead of" existing behaviour (FR-006); hooking each view's existing handler is the smallest change.

## R9 — Showing the mute control

**Decision**: `pageHasAudio(blocks)` (pure, `lib/pageAudio.ts`) walks the **public** blocks of the shown page (top level + group children) for BUTTON/FLIP_CARD content with `audioId`. Since `PublicPageAssembler` already drops incomplete flip cards and the response holds only the published version, a mute control appears only when a visible element has audio (edge case "audio only on hidden blocks"). `AudioMuteToggle` is a `<button aria-pressed>` with `Volume2` / `VolumeX` and the label "Silenciar audio" / "Activar audio", placed in the lesson title line just left of the close X (`ml-auto` moves from the X to a wrapper holding both). Vista previa renders it beside its page title.

## R10 — Builder

**Decision**: `AudioLibraryDialog` (modelled on `ImageLibraryDialog`: paginated 24/page newest first, upload with client pre-check + duration measuring, per-row play/pause preview, rename, replace file, delete with the server's in-use message, choose). `AudioAttachmentField` (in `ButtonBlockEditor` and `FlipCardBlockEditor`): **Añadir audio** / chosen clip name + duration + play + **Cambiar** / **Quitar**. Block cards (`FlipCardBlockCard`, the button card in `PageContentEditor`) show the `AudioMark` with a listen control. Editor previews and Vista previa are wrapped in a `PageAudioProvider`.

**Rationale**: Mirrors the picture workflow the teacher already knows (SC-001); no admin tab, the library is reached only from block editors (spec assumption).

## R11 — Testing

**Decision**:
- Unit: `AudioTypeSnifferTest` (each signature, JPEG/PNG/HTML/SVG/empty → empty), `BlockAudioTest` for `audioId` (absent, null, malformed → 422).
- Integration (CI Postgres, like `LessonImageIntegrationTest` / `FlipCardBlockIntegrationTest`): `LessonAudioIntegrationTest` — upload/list/rename/replace/delete, in-use refusal from draft and from published-only usage, public content with 200, `Range: bytes=0-9` → 206 with 10 bytes, `If-None-Match` → 304, unauthenticated admin → 401/403; block audio — attach to BUTTON and FLIP_CARD, silently dropped from the content of other types (never stored), unknown id → 404, publish copies it, discard restores it, public lesson JSON carries `audioId`/`audioVersion`.
- Front-end: verified in the browser per the constitution (play, toggle stop, single player, mute, page reset, Safari-like Range playback via the dev server).
