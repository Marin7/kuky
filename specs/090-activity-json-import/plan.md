# Implementation Plan: Import Page Activities from JSON

**Branch**: `090-activity-json-import` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/090-activity-json-import/spec.md`

## Summary

The page builder gets an **Importar actividad** dialog. The teacher pastes a JSON document (format `kuky-activity`, version 1) that describes **one** activity of any of the eight kinds, plus the plain blocks it links (buttons, plain-text blocks, text boxes and category groups), each with a local name. An optional `layout` gives explicit top-level rows; only then may it also hold unlinked plain-text blocks as sentence context (e.g. "Yo" · box · "en Madrid").

The server parses the raw pasted text and validates the whole document. Validation reuses the existing per-type normalizers and playability rules, and every problem is collected with its JSON path. A dry-run endpoint returns the list of problems. The real import then creates every block and the activity in one transaction, under the page lock, appended at the end of the draft, and places them with the default arrangement for the kind or with the explicit rows. Anything invalid gives a 422 with the same problem list; nothing is written.

The "instructions for Claude" text and its examples are served by the back end, built from resource files and the same limit constants the validator enforces. An integration test imports every example.

## Technical Context

**Language/Version**: Java 21 (back end); TypeScript 5 strict, React 19 (front end)

**Primary Dependencies**: Spring Boot 3.5 (web, security, JDBC), Jackson; TanStack Start/Router, Shadcn UI. No new dependencies.

**Storage**: PostgreSQL 18. **No migration**: imported blocks are ordinary `lesson_page_blocks` rows.

**Testing**: JUnit 5. Pure unit tests for the parser/validator (`ActivityImportTest`) and integration tests against Postgres in CI (`ActivityImportIntegrationTest`). Front end: lint + build + browser verification.

**Target Platform**: Existing Linux server + SSR front end; the admin uses a desktop browser.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**: Check and import each answer in well under a second for the largest legal document (100 blocks).

**Constraints**:
- Pasted text ≤ 200,000 characters.
- All or nothing.
- Never publishes.
- Teacher-only (`/api/v1/admin/**`).
- Reuses the existing validators; it never duplicates their rules.

**Scale/Scope**: One teacher, occasional imports; documents of at most ~60 blocks in practice (the page limit is 100).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table, no new dependency, and no schema library: a hand-written Jackson tree walker in one pure class. Block creation and layout reuse `PageBlockService.create` / `applyLayout` inside one outer transaction instead of a parallel insert path. Explicit rows are optional, so most documents stay short. |
| II. Component-Driven UI | Pass. New named components `ActivityImportDialog`, `ActivityImportSummary` and `ImportProblemList`, built from Shadcn `Dialog`, `Textarea` and `Button`. |
| III. Evolution-Ready Architecture | Pass. API calls live in `lib/activityImport.ts` (no fetch inside components); the readable summary is a pure function in the same module. |
| Workflow: browser verification | Planned in quickstart.md (import each example, a broken document, and a theory page). |

**Post-design re-check**: Pass. The design adds one service, one pure parser class, one controller, one exception and the resource files; nothing violates the principles.

## Project Structure

### Documentation (this feature)

```text
specs/090-activity-json-import/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Import document (format v1) and derived structures
├── quickstart.md        # Validation guide
├── contracts/
│   ├── api.md           # Endpoints, error shape
│   └── import-format.md # The kuky-activity v1 JSON format
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
back-end/src/main/java/com/kuky/backend/lessons/
├── controller/ActivityImportAdminController.java   # POST …/activity-import[?dryRun=true], GET instructions
├── dto/ActivityImportRequest.java                  # {text} ≤ 200,000 chars
├── dto/ActivityImportCheckResponse.java            # {problems[], blockCount}
├── dto/ImportProblem.java                          # {path, message}
├── exception/ActivityImportInvalidException.java   # carries List<ImportProblem> → 422
├── service/ActivityImport.java                     # PURE: text → ImportPlan | problems (unit-tested)
├── service/ActivityImportService.java              # page/theory/limit checks; create via PageBlockService; layout
└── service/ActivityImportInstructions.java         # assembles instructions text from resources + constants
back-end/src/main/resources/activity-import/
├── instructions.md                                 # template with {{LIMIT}} placeholders
└── examples/{question,fill-answer,multi-blank,drag-drop,matching,sort,classify,find-errors}.json
back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java  # + ActivityImportInvalidException
back-end/src/test/java/com/kuky/backend/lessons/
├── ActivityImportTest.java                         # pure parser/validator
└── ActivityImportIntegrationTest.java              # every example imports; atomicity; theory; limit; dry run

front-end/src/
├── lib/activityImport.ts                           # API calls, local JSON pre-check, summarizeImport()
├── components/admin/lessons/ActivityImportDialog.tsx
├── components/admin/lessons/ActivityImportSummary.tsx
├── components/admin/lessons/ImportProblemList.tsx
├── components/admin/lessons/PageContentEditor.tsx  # "Importar actividad" button (hidden on theory pages)
└── i18n/locales/es.ts (+ ro.ts keys for typing)    # activityImport.* strings
```

**Structure Decision**: Everything goes in the existing `lessons` package beside `PageBlockService`, because the importer is a different way of calling that service, not a new domain. The front end follows the builder's existing admin-component folder.

## Design Overview

1. **Parse** (`ActivityImport.parse(String text)`, pure):
   - Strip one surrounding Markdown code fence, then reject text over 200,000 characters.
   - Parse with Jackson. A syntax error becomes one problem with line and column.
   - Check `format`/`version`. A top-level array, or an `activities` key, is refused as "pega una sola actividad cada vez".
2. **Validate** (same class), collecting every problem with its path:
   - Local block ids are unique and well-formed; block types are allowed; every reference resolves to a block of the right type for its role.
   - Each block's content goes through its existing normalizer (`ButtonContent`, `TextInputContent`, plain text → `RichTextDocument`), with each exception message mapped to the block's path.
   - The activity's stored content is built with **provisional UUIDs** standing in for local names. It goes through the kind's normalizer and its playability rule (`isPlayable` / `ClassifyContent.problems`), evaluated over in-memory `PageBlock` stand-ins.
   - Explicit layout is validated with `PageLayout.validate` over the provisional ids, with problems mapped back to local names.
   - The result is an `ImportPlan`: the blocks to create in order, the activity content as a function of the real ids, and the arrangement.
3. **Import** (`ActivityImportService`, `@Transactional`):
   - Load the page (404), refuse theory lessons (422), lock the page, and check `existing + planned ≤ 100` (`409 LESSON_PAGE_BLOCK_LIMIT_REACHED`).
   - Create the category groups, then their title texts (with `parentId`), then the other blocks, through `PageBlockService.create`. The page is locked and its existing rows are captured before anything is created.
   - Create the activity with real ids substituted, so `requireLinks` runs as usual.
   - Call `applyLayout` with the page's existing rows followed by the new rows.
   - Any exception rolls back the whole transaction.
   - Dry run (`?dryRun=true`) runs only parse + validate + the page/theory/limit checks and writes nothing.
4. **Front end**: the dialog flows Paste → **Revisar** (dry run) → either the problem list, or a summary (from `summarizeImport(doc)`) → **Crear** → reload the builder's blocks. **Copiar instrucciones para Claude** fetches the instructions text and copies it.

## Complexity Tracking

No constitution violations to justify.
