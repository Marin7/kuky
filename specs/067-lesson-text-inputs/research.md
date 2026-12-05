# Research: Lesson Page Text Inputs

## Decision 1 — New block type vs. new table
**Decision**: `TEXT_INPUT` value in `lesson_page_blocks.type`, content `{label}` in JSONB.
**Rationale**: Same as buttons (spec 064): reuses ordering, rows, locking, limit, cascade and teacher-only endpoints. Later activity fields can be added to `content` without a schema change.
**Alternatives**: a dedicated table (rejected: no per-input data to persist yet); a field on TEXT blocks (rejected: inputs must be placeable/arrangeable independently).

## Decision 2 — Type identifier
**Decision**: `TEXT_INPUT` (10 chars, fits `VARCHAR(20)`), migration `V43` (V42 is the latest).
**Alternatives**: `INPUT`/`TEXTBOX` (rejected: ambiguous next to `TEXT`; "input" is the established term in the spec).

## Decision 3 — Visitor text handling
**Decision**: Local React state only, `<input type="text" maxLength={2000}>`, no `<form>`; nothing sent or stored.
**Rationale**: Spec FR-007/FR-009. Native single-line inputs strip pasted line breaks and don't submit on Enter without a form. State resets on reload/page change — accepted by the spec.
**Alternatives**: sessionStorage persistence (rejected: unrequested, YAGNI); `<textarea>` (rejected by clarification).

## Decision 4 — Label rules
**Decision**: Optional, plain text, trim + control chars removed, ≤ 100 (empty allowed, stored `""`).
**Rationale**: Matches the plain-text rules of image alt/caption (≤ 200) and button labels, but shorter since it's a prompt line; spec FR-002.

## Decision 5 — Accessibility
**Decision**: Visible `<label>` bound with `useId`; when empty, `aria-label` with a generic translated "Respuesta". Editor preview uses the same view.

## Decision 6 — Public read path
**Decision**: No change; `PageBlock.viewContent` already passes non-IMAGE content through.

No NEEDS CLARIFICATION items remain.
