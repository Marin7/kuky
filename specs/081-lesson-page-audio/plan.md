# Implementation Plan: Audio on Lesson Page Buttons and Flip Cards

**Branch**: `081-lesson-page-audio` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/081-lesson-page-audio/spec.md`

## Summary

Teachers attach one audio clip, from a new shared **audio library**, to any lesson page BUTTON or FLIP_CARD. Visitors hear it when they click the button (a second click while it plays stops it) or on every turn of the card. Only one clip plays at a time. Every page with audio shows a per-page mute toggle in the lesson title line. The mute choice resets on every page and every revisit.

The technical approach mirrors the picture library of spec 063 and the flip-card picture columns of spec 080:

- **Back end**:
  - A `lesson_audio` table stores the bytes in Postgres, and the type is sniffed from the file content.
  - An `audio_id` FK column (`ON DELETE RESTRICT`) sits on both the draft and the published block tables, and is copied by publish/discard.
  - The id travels inside the block content through the existing block endpoints.
  - A public endpoint serves the bytes with version-busted immutable caching and **HTTP Range** support, which Safari needs.
- **Front end**:
  - A page-level `PageAudioProvider` owns a single `HTMLAudioElement` and the mute state.
  - The provider is keyed by the shown page, so leaving a page stops its audio and every page starts unmuted.
  - The existing button/card views call it from their click handlers.
  - The builder gets an `AudioLibraryDialog` and an `AudioAttachmentField`.

## Technical Context

**Language/Version**: Java 21 (back end), TypeScript 5 strict (front end)

**Primary Dependencies**: Spring Boot 3.5 (Web, Security, JDBC), Flyway 11; React 19, TanStack Start/Router, TailwindCSS 4, Shadcn UI, lucide-react. **No new dependency**: audio is played through the native `HTMLAudioElement`, and Range responses come from Spring's built-in `Resource` handling.

**Storage**: PostgreSQL 18:

- a new `lesson_audio` table (`BYTEA` ≤ 10 MB)
- an `audio_id` column on `lesson_page_blocks` and `lesson_page_published_blocks`
- migration `V60__lesson_audio.sql`

**Testing**:

- JUnit unit tests (`AudioTypeSnifferTest`, `BlockAudioTest`).
- Spring integration tests (`LessonAudioIntegrationTest`, extended `FlipCardBlockIntegrationTest`). These run in CI against a throwaway Postgres.
- Front-end: lint + build, plus browser verification (constitution).

**Target Platform**: Linux server (API) and current evergreen browsers, including Safari/iOS (Range support, user-gesture playback).

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**:

- A clip starts within 1 s of the click on a typical connection, and within 0.3 s on a replay (browser cache, immutable URL) (SC-002).
- Mute is instant (SC-003).

**Constraints**:

- At most one clip audible per page.
- Nothing ever autoplays.
- Recording bytes are only selected by the file query.
- Public recording URLs are immutable per version.
- Clips are ≤ 10 MB each, in MP3/AAC/M4A/OGG/WAV formats.

**Scale/Scope**:

- One teacher and a few hundred clips (low GB in the database).
- Around 6 new back-end classes plus changes to around 6 existing ones.
- Around 6 new front-end components/modules plus changes to around 10 existing ones.

No open questions remain in the Technical Context. The design decisions are settled in [research.md](./research.md) (R1–R11).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment | Status |
|-----------|-----------|--------|
| **I. Simplicity First** | No new dependency. It reuses the proven image-library pattern (table, sniffer, usage UNION, versioned URL) and the existing block endpoints, so there is no new block-audio endpoint. A single audio element replaces any coordination logic. The 10 MB cap and no transcoding keep it small. | ✅ |
| **II. Component-Driven UI** | Every UI element is a named component: `AudioMuteToggle`, `AudioMark`, `AudioLibraryDialog`, `AudioAttachmentField`, `PageAudioProvider`. It is built from Shadcn primitives (Dialog, Button) and lucide icons, with no raw DOM manipulation. The `HTMLAudioElement` is owned by a React context through a ref, not attached to the DOM. | ✅ |
| **III. Evolution-Ready Architecture** | All fetching lives in `lib/lessonAudio.ts`. The pure helpers `pageHasAudio` and `audioOf` live in lib modules. | ✅ |
| Development workflow | UI is verified in a running browser (quickstart scenarios 2–5). The branch is named by the git extension. No dead code. | ✅ |

The constitution's stack table lists Bun, but the repository uses npm (`CLAUDE.md`). This pre-existing mismatch does not affect the feature.

**Post-design re-check (after Phase 1)**: still passing. The data model adds one table and one column pair, the contracts add one admin resource and one public read, and nothing in the design goes beyond what the spec requires.

## Project Structure

### Documentation (this feature)

```text
specs/081-lesson-page-audio/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R11
├── data-model.md        # Phase 1: lesson_audio, audio_id, content shape, visitor state
├── quickstart.md        # Phase 1: validation scenarios
├── contracts/api.md     # Phase 1: endpoints, content shape, UI contract
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/
└── V60__lesson_audio.sql                       # NEW: lesson_audio + audio_id on both block tables

back-end/src/main/java/com/kuky/backend/
├── config/
│   ├── SecurityConfig.java                     # permitAll GET /api/v1/lesson-audio/*/content
│   └── GlobalExceptionHandler.java             # LESSON_AUDIO_NOT_FOUND / _IN_USE / INVALID_LESSON_AUDIO
└── lessons/
    ├── controller/
    │   ├── LessonAudioAdminController.java     # NEW: list/upload/replace/rename/delete
    │   └── LessonAudioController.java          # NEW: public bytes, ResponseEntity<Resource> (Range)
    ├── dto/
    │   ├── LessonAudioResponse.java            # NEW
    │   ├── LessonAudioPageResponse.java        # NEW
    │   └── RenameLessonAudioRequest.java       # NEW
    ├── exception/
    │   ├── LessonAudioNotFoundException.java   # NEW
    │   ├── LessonAudioInUseException.java      # NEW
    │   └── InvalidLessonAudioException.java    # NEW
    ├── model/
    │   ├── LessonAudio.java                    # NEW (metadata)
    │   ├── LessonAudioFile.java                # NEW (bytes)
    │   └── PageBlock.java                      # + audioId, audioVersion; viewContent adds them
    ├── repository/
    │   ├── LessonAudioRepository.java          # NEW (never SELECT data except findFile)
    │   └── PageBlockRepository.java            # BLOCK_COLUMNS + audio_id, join lesson_audio, setAudio
    └── service/
        ├── AudioTypeSniffer.java               # NEW (pure)
        ├── LessonAudioService.java             # NEW
        ├── BlockAudio.java                     # NEW (pure): idOf(content) for BUTTON/FLIP_CARD
        └── PageBlockService.java               # verify + store audio on create/update

back-end/src/test/java/com/kuky/backend/lessons/
├── AudioTypeSnifferTest.java                   # NEW
├── LessonAudioIntegrationTest.java             # NEW
├── BlockAudioTest.java                     # NEW
└── FlipCardBlockIntegrationTest.java           # extended (audio on card, publish/discard)

front-end/src/
├── lib/
│   ├── lessonAudio.ts                          # NEW: API client, URL, pre-check, measureDurationMs, audioOf
│   ├── pageAudio.ts                            # NEW: pageHasAudio(blocks)
│   └── pageBlocks.ts                           # ButtonBlockContent / FlipCardContent + audioId/audioVersion
├── components/lessons/
│   ├── PageAudioContext.tsx                    # NEW: PageAudioProvider, useBlockAudio, useAudioState
│   ├── AudioMuteToggle.tsx                     # NEW
│   ├── AudioMark.tsx                           # NEW
│   ├── ButtonBlockView.tsx                     # mark + toggle on click
│   ├── FlipCardBlockView.tsx                   # mark + play on every turn
│   ├── BlockRenderer.tsx                       # LinkedButton plays
│   ├── LinkedItemButton.tsx                    # click/select plays
│   └── MatchingItem.tsx                        # BUTTON item plays
├── components/admin/lessons/
│   ├── AudioLibraryDialog.tsx                  # NEW
│   ├── AudioAttachmentField.tsx                # NEW
│   ├── ButtonBlockEditor.tsx                   # + AudioAttachmentField, provider around preview
│   ├── FlipCardBlockEditor.tsx                 # + AudioAttachmentField, provider around preview
│   ├── FlipCardBlockCard.tsx                   # audio mark + listen
│   └── PageContentEditor.tsx                   # button card audio mark; provider for builder previews
├── routes/
│   ├── lecciones.$lessonId.tsx                 # PageAudioProvider keyed by page id around title line + page; AudioMuteToggle left of X
│   └── panel_.vista-previa.$pageId.tsx         # provider + toggle beside the page title
└── i18n/locales/{es,en,ro}.ts                  # lessonView.audio.*, admin audio library strings
```

**Structure Decision**: This is the existing web application layout. Everything for the back end goes in the `lessons` package next to the picture library it mirrors. On the front end, visitor-facing pieces go in `components/lessons/`, builder pieces in `components/admin/lessons/`, and API/pure helpers in `lib/`.

## Key Design Notes

1. **Migration V60** (see [data-model.md](./data-model.md)):
   - Create `lesson_audio` with type/size checks and the `created_at` index.
   - Add `audio_id` + partial index to both block tables.
   - Add the type check on the draft table only.
   - No backfill is needed, because the column is nullable.
2. **Block audio flow**:
   1. `BlockAudio.idOf(content)` reads the audio id (BUTTON/FLIP_CARD only); the unchanged normalizers keep it out of the JSONB.
   2. `PageBlockService.create/update` runs under the existing `lockForEdit` and verifies the clip exists (404).
   3. `PageBlockRepository.setAudio(id, audioId)` stores it.
   4. `viewContent()` adds `audioId`/`audioVersion`.
   5. The page is marked draft-changed as usual.
3. **Usages**: `LessonAudioRepository` UNIONs the draft and published tables on `audio_id`, so delete is refused while either version uses the clip (FR-003). The FK RESTRICT catches races, which are mapped to `LESSON_AUDIO_IN_USE`.
4. **Public bytes**: the endpoint returns a `ByteArrayResource` inside `ResponseEntity`, so Spring answers Range requests with 206. The ETag/304 check is done before loading the bytes (R4).
5. **Player semantics** (R7):
   - Button: `toggle(blockId, url)`. Flip card: `play(blockId, url)` on every turn.
   - `play()` is called synchronously in the handler.
   - The mute check happens first.
   - Unmounting the provider stops playback.
6. **Mute visibility**: `pageHasAudio(page.blocks)` is computed on the published public blocks, after incomplete cards are dropped (R9).
7. **CLAUDE.md** gets a **Lesson page audio** bullet when the feature lands, and the `/lecciones` and `/panel` table rows mention audio and the mute toggle.

## Complexity Tracking

No constitution violations, so no justification is needed.
