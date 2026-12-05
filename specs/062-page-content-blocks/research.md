# Research: Page Content Blocks (Text)

## R1 — Storage format for rich text: structured JSON, not HTML

- **Decision**: Store a text block's content as a JSON document (ProseMirror/Tiptap-style tree: `doc` → `paragraph` / `heading` (level 2|3) / `bulletList` / `orderedList` → `listItem` → inline `text` nodes with marks `bold`, `italic`, `link`). Also allow `hardBreak`.
- **Rationale**: The text is shown to the public, so XSS is the main risk (FR-011). A whitelisted JSON tree can only express what the schema allows; rendering through React elements means no HTML is ever injected. This mirrors the repository's existing "safe by construction" rich-text precedent and avoids adding an HTML sanitizer library to the back-end.
- **Alternatives considered**: (a) Store HTML + server-side sanitizer (OWASP/Jsoup) — adds a dependency, and any sanitizer gap is a stored-XSS bug; rendering requires `dangerouslySetInnerHTML`. (b) Markdown — needs a parser on both sides, and non-technical teacher can't be expected to type it; WYSIWYG still needs a conversion layer.

## R2 — Server-side "sanitizing" = normalizing

- **Decision**: `RichTextDocument.normalize(JsonNode)` walks the submitted tree and builds a clean copy: unknown node types are unwrapped to their text children (so pasted content keeps its words), unknown marks are dropped, heading levels are mapped to the two permitted (1–2 → section, 3+ → subheading), links are kept only when `href` is `http`/`https`/`mailto`/`tel` or a same-site path (starts with a single `/`, not `//`, no backslashes/control chars), empty text nodes and empty containers are removed. The normalized copy is what gets stored and returned. Visible-text length (sum of text nodes) is computed on the normalized copy: 0 → `422`, > 10,000 → `422`.
- **Rationale**: Matches the spec's "unsafe parts are removed, permitted formatting kept" and "other heading levels converted to the nearest permitted". Unit-testable without a database (SC-003).
- **Alternatives considered**: Reject any document containing a disallowed element — hostile to paste-from-Word workflows (spec edge case) and the teacher would see errors for content she can't see.

## R3 — Rendering

- **Decision**: A small recursive `RichTextDocument` React component maps nodes → elements (`p`, `h2`, `h3`, `ul`, `ol`, `li`, `strong`, `em`, `a`). External links (`http(s)`, `mailto`, `tel`) get `target="_blank" rel="noopener noreferrer"` except `mailto`/`tel`, which open normally; same-site links are plain anchors (same tab; a full page load is acceptable and avoids typing arbitrary teacher-entered paths against the router's typed `Link`). The renderer re-checks `href` against the same rule as the server (defence in depth) and renders plain text when it fails.
- **Rationale**: FR-012 and spec scenario US4-4/5. No raw HTML injection path exists.
- **Alternatives considered**: Use Tiptap's HTML generator on the public page — pulls the editor library into the public bundle for no reason.

## R4 — Editor library

- **Decision**: Tiptap (ProseMirror). Starter kit gives bold/italic/headings/lists/history; configure headings to levels `[2, 3]`, disable code, blockquote, strike, horizontal rule, code block; add the Link extension (`openOnClick: false`, `autolink` off). Created with `immediatelyRender: false` because the app is SSR (CLAUDE.md: client-only code in effects/handlers); the editor is only used on the admin route. The editor's `getJSON()` output is sent as-is; the server's normalization is the source of truth. Confirm at implementation time whether the installed major version bundles Link in the starter kit.
- **Rationale**: Emits exactly the JSON format chosen in R1, handles paste cleanup, lists and history. Keeps the "unsaved changes" warning simple (compare saved vs current JSON).
- **Alternatives considered**: Lexical (similar, larger API surface), Slate (more hand-wiring), hand-rolled contenteditable (rejected, see plan Complexity Tracking).

## R5 — Concurrency and ordering

- **Decision**: Every block mutation runs in one transaction that first locks the owning **page** row (`SELECT … FROM lesson_pages WHERE id = :id FOR UPDATE`), then re-reads. Create appends at `count`, delete compacts to 0..n−1, reorder takes the page's full ordered id list (mismatch → 422), exactly like units/lessons. Deleting a page already cascades; its delete path locks the lesson, and a concurrent block mutation waiting on the page lock then finds the page gone → 404.
- **Rationale**: Reuses the established pattern; guarantees SC-005/SC-006 under races. "Last save wins" for two edits of one block (edit only touches `content`, `updated_at`).
- **Alternatives considered**: Optimistic version column — extra complexity; the spec explicitly accepts last-write-wins.

## R6 — Response size on the public view

- **Decision**: Extend `GET /api/v1/lessons/{id}` so each page carries `blocks`. Load blocks for the whole lesson in a single query ordered by (page order, block order) and group in memory.
- **Rationale**: Preserves instant client-side page switching (FR-021, SC-008) and the existing URL/clamping behaviour; no new public endpoint.
- **Risk / tripwire**: Theoretical worst case is large (50 × 30 × 10,000 chars). Realistic lessons are a few KB per page. If real lessons ever approach ~1 MB, switch to loading only the current page's blocks (add `GET /api/v1/lesson-pages/{id}/blocks` and prefetch the next page); the block JSON shape would not change.
- **Alternatives considered**: Per-page public endpoint now — adds a loading state on every page change and a second public route for a problem that doesn't exist yet.

## R7 — Where the editor lives

- **Decision**: New admin route `/panel/paginas/{pageId}` (file `panel_.paginas.$pageId.tsx`), opened from an "Edit content" action in `LessonPagesDialog`; admin-guarded like `panel_.quizzes.$quizId`. It shows the page title/description (read-only context), the block list with add / edit / move up / move down / delete, and a back link to the panel's Lecciones tab.
- **Rationale**: Spec clarification (dedicated full-width editor); repository precedent for full-page admin editors.
- **Unsaved changes (FR-020)**: each text block has an explicit **Save** and a dirty state; leaving the route, closing the block, or reloading with a dirty block prompts via the router blocker plus `beforeunload`.

## R8 — Block `type` extension seam

- **Decision**: `type` is `VARCHAR(20)` with a `CHECK (type IN ('TEXT'))` constraint that later specs relax in their own migration; per-type validation lives in the service (`TEXT` → `RichTextDocument.normalize`). The public/admin DTOs expose `{id, type, content}` with `content` as raw JSON so new types need no DTO change.
- **Rationale**: Satisfies FR-002 without building a registry for a single type (constitution I).
- **Alternatives considered**: Separate table per type — contradicts the "no new table per block type" goal.
