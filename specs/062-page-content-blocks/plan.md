# Implementation Plan: Page Content Blocks (Text)

**Branch**: `062-page-content-blocks` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/062-page-content-blocks/spec.md`

## Summary

Add **content blocks** to lesson pages: 0–30 ordered blocks per page, one block type for now (**text**, rich text with bold, italic, two heading levels, bullet/numbered lists and links). The teacher opens a dedicated full-width editor from an "Edit content" action on each page in the existing **Páginas** dialog; visitors see the blocks below the page title/description on `/lecciones/{id}`.

Approach:

- **Safe by construction, not by HTML sanitizing.** A text block is stored as a small structured document (JSON), not HTML. The server **normalizes** every submitted document against a whitelist (allowed node types, marks, heading levels, link targets) and stores only the normalized result; the public view renders it through React elements — there is no `dangerouslySetInnerHTML` anywhere. This follows the precedent of the existing rich-text model (`FormattedTextSegment`: "safe by construction") and needs no HTML-sanitizer dependency.
- **Block table with `type` + `content JSONB`**, so images/buttons (specs 063/064) add a new `type` and a validator, not a new table.
- **Existing public endpoint is extended** (`GET /api/v1/lessons/{id}`): each page gains a `blocks` array, so page navigation stays client-side and instant (FR-021). Pages without blocks serialize `blocks: []` and render exactly as before.
- **Admin endpoints** under the already-protected `/api/v1/admin/**`, every mutation locking the page row so the 30-block limit and contiguous positions hold under concurrency.
- **Editor**: Tiptap (ProseMirror) in a new admin route `panel_.paginas.$pageId` (same pattern as `panel_.quizzes.$quizId`), emitting the same JSON document the server validates.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: existing — Spring Boot 3.5, Spring Security, NamedParameterJdbcTemplate, Jackson, Flyway 11; React 19, TanStack Start/Router, Tailwind 4, Shadcn UI, react-i18next. **New (front-end only)**: Tiptap (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, plus the Link extension if not bundled in the installed major) — the only new dependency; no back-end dependency is added.

**Storage**: PostgreSQL 18 — new table `lesson_page_blocks` (`V39__lesson_page_blocks.sql`), `content JSONB`

**Testing**: JUnit integration test `LessonPageBlockIntegrationTest` (CI against Postgres, skipped locally per CLAUDE.md) plus a plain unit test for the document normalizer (no DB needed, runs locally); manual browser verification of the editor and the public view (constitution workflow rule)

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: A lesson page with 30 blocks shows in < 2 s (SC-007) and page-to-page navigation makes no request (SC-008) — blocks of the whole lesson come back in one extra indexed query (`WHERE lesson_page_id IN (pages of lesson)`), not one per page.

**Constraints**: ≤ 30 blocks per page and ≤ 10,000 visible characters per text block enforced server-side (FR-009/010); admin-only writes via the existing `/api/v1/admin/**` ADMIN rule (FR-016); public read stays unauthenticated (FR-015); pages with no blocks must serialize/render as before (FR-014); unsafe content never reaches visitors (FR-011/012).

**Scale/Scope**: Tens of lessons, up to 50 pages each, up to 30 blocks per page; one teacher editor. Worst-case lesson payload (50 × 30 × 10,000 chars) is theoretical; realistic lessons are far smaller. See research R6 for the tripwire.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass, with one justified dependency. A real rich-text editor (lists, headings, links, undo, paste cleanup) is a concrete present need (FR-005) and hand-rolling `contenteditable` is the riskier path; Tiptap is confined to the admin editor route. No HTML sanitizer, no block registry framework, no drag-and-drop: move up/down only, one `type` value today. |
| II. Component-Driven UI | Pass. New `PageContentEditor`, `TextBlockEditor`, `BlockList` (admin) and `BlockRenderer`/`RichTextDocument` (public) components built from Shadcn primitives; no raw DOM manipulation outside the editor library. |
| III. Evolution-Ready Architecture | Pass. API calls live in `front-end/src/lib/pageBlocks.ts`; the `type` discriminator + JSONB payload is exactly the extension seam for specs 063/064. |
| Development Workflow | Editor and public view will be verified in a running browser before completion. |

New dependency is justified above; Complexity Tracking records it.

## Project Structure

### Documentation (this feature)

```text
specs/062-page-content-blocks/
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
├── src/main/resources/db/migration/V39__lesson_page_blocks.sql                (new)
├── src/main/java/com/kuky/backend/
│   ├── lessons/
│   │   ├── controller/PageBlockAdminController.java                           (new)
│   │   ├── dto/{PageBlockResponse, PageBlockAdminResponse, PageBlockRequest,
│   │   │        ReorderPageBlocksRequest}.java                                 (new)
│   │   │   └── LessonPageResponse.java                    (+ blocks: List<PageBlockResponse>)
│   │   ├── exception/{PageBlockNotFoundException, PageBlockLimitException}.java (new)
│   │   ├── model/PageBlock.java                                               (new)
│   │   ├── repository/PageBlockRepository.java                                (new)
│   │   │   └── LessonPageRepository.java                  (+ lockPage)
│   │   ├── service/{PageBlockService, RichTextDocument}.java                  (new)
│   │   │   └── LessonPageService.java                     (getLessonView attaches blocks)
│   └── config/GlobalExceptionHandler.java                 (+2 handlers)
└── src/test/java/com/kuky/backend/lessons/
    ├── RichTextDocumentTest.java                                              (new, pure unit)
    └── PageBlockIntegrationTest.java                                          (new)

front-end/src/
├── lib/pageBlocks.ts                                  (new: types, limits, admin API calls)
├── lib/lessonPages.ts                                 (LessonPage gains blocks)
├── components/lessons/{BlockRenderer, RichTextDocument}.tsx                   (new, public)
├── components/admin/lessons/{PageContentEditor, TextBlockEditor}.tsx          (new)
├── components/admin/lessons/LessonPagesDialog.tsx     (+ "Edit content" action)
├── routes/panel_.paginas.$pageId.tsx                  (new, admin-only)
├── routes/lecciones.$lessonId.tsx                     (render blocks below description)
└── i18n/locales/{es,en,ro}.ts                         (new strings)
```

**Structure Decision**: Blocks live inside the existing `lessons` package (children of a lesson page, same lifecycle, same view endpoint), mirroring how pages live there. The editor is a new admin route rather than a bigger dialog, matching the existing `panel_.quizzes.$quizId` / `panel_.tareas.$homeworkId` pattern for full-width editors.

## Complexity Tracking

| Addition | Why needed | Simpler alternative rejected because |
|----------|-----------|--------------------------------------|
| Tiptap front-end dependency | FR-005 needs real rich-text editing (headings, lists, links, paste cleanup, undo) | A hand-written `contenteditable` editor is a known source of bugs and would be more code than the dependency; the existing `RichTextEditor` is a colour/highlight/strike model with no lists, headings or links and cannot be stretched to this. |
