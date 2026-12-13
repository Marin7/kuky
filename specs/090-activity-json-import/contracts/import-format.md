# Contract: `kuky-activity` import format, version 1

One JSON object describes **exactly one** activity together with the blocks it links. Unknown fields are ignored. One surrounding Markdown code fence (```json … ```) is tolerated. The pasted text is at most 200,000 characters.

## Top level

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `format` | `"kuky-activity"` | recommended | Tolerated when missing (R8). Any other value is an error. |
| `version` | `1` | yes | Any other value → "versión no compatible (se admite la 1)". |
| `kind` | string | yes | `QUESTION` \| `FILL_ANSWER` \| `MULTI_BLANK` \| `DRAG_DROP` \| `MATCHING` \| `SORT` \| `CLASSIFY` \| `FIND_ERRORS` |
| `prompt` | string | no | Instruction, 0–300 characters. |
| `explanation` | string | no | 0–300 characters; shown after a right answer. |
| `blocks` | array | yes | The blocks to create (below). Local `id`s are unique. |
| kind fields | — | yes | See the per-kind sections below. |
| `layout` | object | no | Explicit arrangement that replaces the default (see "Layout"). |

A top-level array, or a key `activities`, is refused with "Pega una sola actividad cada vez."

## Blocks

Each entry has a local `id`: 1–40 characters from `[A-Za-z0-9_-]`, unique within the document. The id `activity` is reserved for the activity block in `layout`.

| `type` | Fields | Rules (same as the builder) |
|--------|--------|-----------------------------|
| `BUTTON` | `label`, `color?`, `size?` | label 1–40 plain text; color ∈ `primary\|blue\|green\|amber\|red\|slate` (default `primary`); size ∈ `SMALL\|MEDIUM\|LARGE` (default `MEDIUM`) |
| `TEXT` | `text` | Plain text, 1–10,000 visible characters; each line becomes a paragraph; nothing is interpreted as formatting. |
| `TEXT_INPUT` | `label?` | Label 0–100 characters; always a single-line box. |
| `GROUP` | `title?` | Only as a CLASSIFY category; `title` (1–10,000 characters) is its name, created as its only (text) child. |

Pictures and audio are not supported (FR-014).

## Kinds (references are local block ids)

| `kind` | Fields | Allowed block types per role | Rules |
|--------|--------|------------------------------|-------|
| `QUESTION` | `answers: [id…]`, `correct: id` | answers: BUTTON | 2–4 answers; `correct` ∈ answers |
| `FILL_ANSWER` | `input: id`, `accepted: [string…]` | input: TEXT_INPUT | 1–5 accepted answers, each 1–100 characters |
| `MULTI_BLANK` | `blanks: [{input: id, accepted: [string…]}]` | input: TEXT_INPUT | 1–10 blanks, 1–10 accepted answers each (1–100 characters) |
| `DRAG_DROP` | `items: [id…]`, `targets: [{input: id, accepts: [id…]}]` | items: BUTTON; target input: TEXT_INPUT | 2–10 items, 1–10 targets, each accepting ≥ 1 item; no two targets limited to the same single item |
| `MATCHING` | `left: [id…]`, `right: [id…]`, `pairs: [[leftId, rightId]…]` | BUTTON or TEXT | 2–10 per side; every left item paired exactly once; each right item used at most once (extra right items are distractors) |
| `SORT` | `order: [id…]` (correct order) | BUTTON or TEXT | 2–10 items with ≥ 2 distinct contents |
| `CLASSIFY` | `categories: [id…]`, `items: [{block: id, category: id}]` | categories: GROUP; items: BUTTON or TEXT | 2–6 categories, 2–10 items, every item assigned, every category used, identical items not split across categories |
| `FIND_ERRORS` | `items: [{block: id, wrong: bool, correction?: string}]` | BUTTON or TEXT | 2–20 items, ≥ 1 wrong and ≥ 1 correct; `correction` 0–100 characters, only on wrong items |

Further rules:
- Every BUTTON and TEXT_INPUT must be referenced by the activity. A TEXT block may be left unreferenced only when `layout.rows` places it (sentence context, e.g. "Yo" · box · "en Madrid"). Every GROUP must be a classify category. Otherwise: "«x» no forma parte de la actividad".
- A block used in two roles is an error.
- The document creates at most `100 − blocks already on the page` blocks. The count includes the activity block and the title texts of groups.

## Layout (optional)

```json
"layout": {
  "rows": [["activity"], ["t1", "in1", "t2"]]
}
```

- `rows` lists the **top-level** blocks: every created block (including `activity` and the category groups) exactly once, 1–6 per row. A category group's title is inside the group and is not listed.
- There is no way to put blocks inside groups: every block other than a category title is top-level.
- When `layout` is absent, the default for the kind applies (research R5). The two are never mixed.

## Example (MATCHING, default layout)

```json
{
  "format": "kuky-activity",
  "version": 1,
  "kind": "MATCHING",
  "prompt": "Une cada verbo con su traducción.",
  "blocks": [
    {"id": "l1", "type": "BUTTON", "label": "comer"},
    {"id": "l2", "type": "BUTTON", "label": "beber"},
    {"id": "r1", "type": "BUTTON", "label": "a mânca", "color": "blue"},
    {"id": "r2", "type": "BUTTON", "label": "a bea", "color": "blue"}
  ],
  "left": ["l1", "l2"],
  "right": ["r1", "r2"],
  "pairs": [["l1", "r1"], ["l2", "r2"]]
}
```

Each of the eight kinds has a full example in `back-end/src/main/resources/activity-import/examples/`, and they are included in the instructions for Claude.

## Problem paths

Problems use a JSONPath-like location: `$` for the document, `blocks[3].label`, `pairs[1][0]`, `targets[0].accepts[2]`, `layout.rows[2]`, `activity` (for rules that concern the whole activity, such as playability). A syntax error uses `línea L, columna C`.
