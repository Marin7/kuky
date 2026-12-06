# Implementation Plan: Draft and Publish for Lesson Pages

**Branch**: `079-page-draft-publish` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/079-page-draft-publish/spec.md`

## Summary

Every lesson page gets a teacher-only **draft** and a **published version** that is the only thing visitors see. The existing tables (`lesson_pages.title/description`, `lesson_page_blocks`) become the draft, so the whole page builder keeps working unchanged. A new mirror table, `lesson_page_published_blocks` (same columns, **same block ids**), plus `published_*` columns on `lesson_pages` hold the published version.

- **Publish and discard**: each is a single-transaction table copy under the existing page lock.
- **State**: derived from `published_at` (NULL = Borrador) and a `has_unpublished_changes` flag that every draft mutation sets.
- **Public reads**: the lesson view, activity `check`/`reveal`, next-lesson lookup and progress counts switch to published pages and published blocks.
- **Builder**: gains a status badge, **Publicar**, **Descartar cambios** and a teacher-only **Vista previa** (draft in the student layout, local checks, no progress recorded). The Páginas dialog shows each page's status.

Details: [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, React 19 (front-end)

**Primary Dependencies**: Spring Boot 3.5, Spring Security, `NamedParameterJdbcTemplate`, Flyway 11; TanStack Start/Router, TailwindCSS 4, Shadcn UI, react-i18next, `@dnd-kit` (existing). **No new dependencies.**

**Storage**: PostgreSQL 18. One migration, `V58__page_draft_publish.sql`: 4 columns on `lesson_pages`, the new table `lesson_page_published_blocks`, and a backfill.

**Testing**: JUnit 5 + Spring Boot integration tests (run in CI against throwaway Postgres; skipped locally); `npm run build` / `npm run lint`; browser verification per the constitution.

**Target Platform**: Linux server (API) + SSR web front-end; teacher on desktop, students on desktop/mobile.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**: Publish/discard copy ≤ 100 blocks in one statement each; well under 1 s. Public lesson reads add no queries (same queries, other table).

**Constraints**:
- Draft data, including answer keys, must never reach non-teachers.
- Publish is all-or-nothing.
- Existing pages must look identical on release day.
- Page reorder/delete stay immediate.
- No unpublish.
- No multi-page publish.

**Scale/Scope**: ≤ 50 pages per lesson, ≤ 100 blocks per page, one teacher.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment | Status |
|-----------|------------|--------|
| I. Simplicity First | The draft reuses the existing tables and code paths. The published version is a plain mirror table filled by `INSERT … SELECT`. State is one boolean plus a nullable timestamp. No version history, scheduling or diffing (all rejected in research R1–R3). | ✅ |
| II. Component-Driven UI | New named components: `PageStatusBadge`, `PublishBar` (status + Publicar + Descartar + Vista previa), `DiscardChangesDialog`, preview route component. Shadcn `Button`/`AlertDialog`/`Badge`/`Tooltip`. | ✅ |
| III. Evolution-Ready Architecture | API calls live in `lib/lessonPages.ts` (`publishLessonPage`, `discardLessonPageChanges`, `getLessonPagePreview`), never inline in components. | ✅ |
| Workflow: browser verification | The quickstart scenarios are run in the browser before tasks are marked complete. | ✅ |
| Workflow: no dead code | The public-view assembly moves into a shared helper rather than being copied for the preview. | ✅ |

Note: the constitution lists Bun and the Lovable Vite config. The project actually uses npm (see `CLAUDE.md`); that drift predates this feature and doesn't affect the gate.

**Post-design re-check**: ✅ No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/079-page-draft-publish/
├── plan.md              # This file
├── research.md          # Phase 0 — design decisions R1–R9
├── data-model.md        # Phase 1 — schema, states, transitions
├── quickstart.md        # Phase 1 — validation scenarios
├── contracts/
│   └── api.md           # Phase 1 — new/changed endpoints
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/
└── V58__page_draft_publish.sql                 # NEW: columns, mirror table, backfill

back-end/src/main/java/com/kuky/backend/
├── lessons/
│   ├── model/
│   │   ├── LessonPage.java                     # + publishedTitle/Description/At, hasUnpublishedChanges, status()
│   │   └── LessonPageStatus.java               # NEW enum DRAFT | PUBLISHED | CHANGED
│   ├── repository/
│   │   ├── BlockSet.java                       # NEW enum DRAFT/PUBLISHED → table name
│   │   ├── PageBlockRepository.java            # reads take BlockSet; + copyDraftToPublished / copyPublishedToDraft
│   │   ├── LessonPageRepository.java           # + findPublishedByLesson, markDraftChanged, publishText, restoreText
│   │   ├── LessonRepository.java               # findNextNonEmptyLessonId → published pages only
│   │   └── LessonImageRepository.java          # usage_count / findUsages across both block tables
│   ├── service/
│   │   ├── PublicPageAssembler.java            # NEW: tagging/hiding logic moved out of getLessonView
│   │   ├── LessonPageService.java              # public view from published; publish(), discard(), preview(); update marks changed
│   │   └── PageBlockService.java               # check/reveal read PUBLISHED; every mutation marks draft changed
│   ├── dto/
│   │   ├── LessonPageAdminResponse.java        # + status, publishedAt
│   │   └── LessonPagePreviewResponse.java      # NEW
│   ├── exception/
│   │   └── LessonPageNotPublishedException.java # NEW → 409 LESSON_PAGE_NOT_PUBLISHED
│   └── controller/
│       └── LessonPageAdminController.java      # + POST publish, POST discard, GET preview
├── progress/
│   ├── repository/ProgressRepository.java      # counts/completed ids over published pages only
│   └── service/ProgressService.java            # markCompleted refuses never-published pages (404)
└── config/GlobalExceptionHandler.java           # map LessonPageNotPublishedException

back-end/src/test/java/com/kuky/backend/
├── lessons/PageDraftPublishIntegrationTest.java    # NEW: visibility, publish, discard, check vs published, preview auth
├── lessons/LessonPageIntegrationTest.java          # status in admin responses; public view counts
├── lessons/LessonImageIntegrationTest.java         # in-use via published-only reference
└── progress/ProgressIntegrationTest.java            # totals ignore draft pages; completion of draft page → 404

front-end/src/
├── lib/lessonPages.ts                          # LessonPageStatus, status/publishedAt, publish/discard/preview calls
├── components/admin/lessons/
│   ├── PageStatusBadge.tsx                     # NEW
│   ├── PublishBar.tsx                          # NEW: status, Publicar, Descartar cambios, Vista previa
│   ├── DiscardChangesDialog.tsx                # NEW (AlertDialog)
│   ├── PageContentEditor.tsx                   # + onSaved / onBusyChange callbacks
│   ├── PageDetailsForm.tsx                     # + onSaved callback
│   └── LessonPagesDialog.tsx                   # PageStatusBadge per page
├── components/lessons/
│   └── BlockRenderer.tsx                       # + localChecks prop (preview)
├── lib/pageBlocks.ts                           # shared helper: 404 on check/reveal → "Esta actividad ha cambiado…" (R7)
├── routes/panel_.paginas.$pageId.tsx           # hosts PublishBar; status, dirty/busy → Publicar disabled; discard reload
├── routes/panel_.vista-previa.$pageId.tsx      # NEW: teacher-only draft preview
└── i18n/locales/{es,en,ro}.ts                  # new keys: status labels, publish/discard/preview, stale activity
```

**Structure Decision**: The existing web-application layout (`back-end/` Spring Boot, `front-end/` TanStack Start). All back-end changes stay in the existing `lessons` and `progress` packages; no new package.

## Implementation Notes (for /speckit-tasks)

1. **Migration first**. V58 adds the columns, creates the mirror table (FKs: page CASCADE, parent self CASCADE, image RESTRICT; indexes on page, parent and image), backfills `published_*` and copies all blocks.
2. **Read switch**: `BlockSet` on `PageBlockRepository.findByPage`/`findByLesson`/`findById`/`findTopLevel`/`findChildren`. The existing callers in `PageBlockService` mutations explicitly use `DRAFT`; `check`/`reveal` use `PUBLISHED`.
3. **Assembler extraction**: move the body of `getLessonView` into `PublicPageAssembler.blocksByPage(blocks, adminContent)`. With `adminContent = false` (`getLessonView`, published rows) content is `publicContent()` with the `linkedPublic` overrides, as today; with `true` (`preview`, the one draft page) it is `viewContent()` with the same derived fields merged in (`targetIds`, `blankIds`, `leftIds`/`rightIds`), so the activity views get the lists they read publicly while still checking locally. Do this as a pure refactor first and keep `LessonPageIntegrationTest` green before switching tables.
4. **Mark changed**: add `markDraftChanged(pageId)` right after every `pages.lockPage(...)` in `PageBlockService` mutations (via a private `lockForEdit`) and in `LessonPageService.update`. The theory-lesson page insert in `LessonService` needs nothing (new pages are `DRAFT`).
5. **Publish/discard** in `LessonPageService`: `lockAndReload` (lesson lock), then `pages.lockPage(id)` so it serialises with block edits. Then copy, update text/flags, and return `toAdmin`.
6. **Security**: the preview lives under `/api/v1/admin/**`, so no `SecurityConfig` change. The public check/reveal never touch `lesson_page_blocks` again; add a test asserting a draft-only activity id gives 404 on the public check.
7. **Front-end builder**: `PublishBar` sits in the builder route's header (`panel_.paginas.$pageId.tsx`, which already owns the page state and the dirty flags). Publicar is disabled when the status is `PUBLISHED`, any editor is dirty, the details form is dirty or a layout save is in flight. Every successful save callback moves `PUBLISHED → CHANGED`. Discard reloads blocks and details. Vista previa opens `/panel/vista-previa/{pageId}` in a new tab.
8. **Preview route**: admin guard like the other `panel_` routes. Data loads in `useEffect` (SSR rule). `<BlockRenderer blocks={preview.blocks} localChecks />`, no `ContinueBar`, no progress calls.
9. **Docs**: update root `CLAUDE.md` (Lesson pages / Course progress notes, `/lecciones` and `/panel` rows) and `contracts/api.md` (new error code) as part of the feature.

## Complexity Tracking

*No constitution violations; nothing to justify.*
