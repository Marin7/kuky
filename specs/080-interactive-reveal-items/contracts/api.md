# API Contract: Interactive Flip Cards

**No new endpoints.** A card is a block of type `FLIP_CARD` created, edited, moved and deleted through the existing page-block endpoints (teacher-only, under `/api/v1/admin/**`) and read through the existing public lesson view. Error shape and codes are unchanged (`{"error","message"}`).

## Content in requests (create / update)

```json
{
  "front": { "kind": "ICON",  "icon": "lightbulb", "label": "¿Qué es?" },
  "back":  { "kind": "TEXT",  "text": "Un verbo que cambia la raíz." },
  "color": "blue",
  "size":  "MEDIUM"
}
```

```json
{
  "front": { "kind": "IMAGE", "imageId": "<uuid>", "alt": "Un gato", "label": "" },
  "back":  { "kind": "IMAGE", "imageId": "<uuid>", "alt": "El gato, escrito" },
  "color": "primary",
  "size":  "LARGE"
}
```

The top-level request field `imageId` (used by IMAGE blocks) is **rejected** for `FLIP_CARD` (422); card pictures go inside `front` / `back`.

### `POST /api/v1/admin/lesson-pages/{pageId}/blocks`

Body `{ "type": "FLIP_CARD", "content": {…}, "parentId": "<groupId>"? }`.

- `back.text` may be empty **only here** (fresh card); everything else is validated as on update.
- Allowed on regular **and** theory lessons, at top level or inside a group (`parentId`).
- Errors: 422 `VALIDATION_ERROR` (bad field, over-limit text, unknown icon/colour/size/kind, IMAGE side without `imageId`, top-level `imageId` present); 404 `LESSON_IMAGE_NOT_FOUND` (unknown picture); 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`; 409 `GROUP_FULL`; 404 page/group not found. Response 201: `PageBlockAdminResponse` (below).

### `PUT /api/v1/admin/lesson-page-blocks/{id}`

Body `{ "content": {…} }`. Must be complete: `back.text` 1–120 or a back picture; a front picture when `front.kind = "IMAGE"`; `label` ≤ 60; `alt` ≤ 200. Switching a side to ICON/TEXT clears its picture. Same errors as create. Marks the page draft as changed (spec 079).

### Other existing endpoints — unchanged behaviour

- `PUT /lesson-pages/{id}/blocks/layout`: cards are ordinary leaf blocks (allowed in `rows` and in `groups`).
- `DELETE /lesson-page-blocks/{id}`: removes the card only; its pictures stay in the library.
- `POST /lesson-pages/{id}/publish` / `…/discard`: copy the card with both picture references.
- `DELETE /admin/lesson-images/{id}`: 409 `LESSON_IMAGE_IN_USE` when any draft or published card uses the picture on either side; the message lists "lección › página" places as today.
- `PUT /admin/lesson-images/{id}/file`: bumps `version`, which card responses pick up.

## Content in responses

Admin (`PageBlockAdminResponse`), preview (`GET /admin/lesson-pages/{id}/preview`) and public (`GET /api/v1/lessons/{id}`) all return the same card content — nothing is secret:

```json
{
  "id": "<uuid>", "type": "FLIP_CARD", "row": 1,
  "content": {
    "front": { "kind": "IMAGE", "imageId": "<uuid>", "version": 3, "alt": "Un gato", "label": "" },
    "back":  { "kind": "TEXT", "text": "el gato" },
    "color": "primary", "size": "LARGE"
  }
}
```

- `version` appears next to every `imageId`; the client builds the URL with `lessonImageUrl(imageId, version)`.
- **Public lesson view and preview omit incomplete cards** (empty back, or a picture side without its picture), at top level and inside groups. Admin block lists include them.
- Inside a group the card appears in the group's `children` with its `row`, like other children.

## Front-end mirrors (keep identical to Java)

`lib/pageBlocks.ts`: `FLIP_CARD_ICONS` (= `FlipCardContent.ICONS`), `FLIP_CARD_LABEL_MAX_LENGTH = 60`, `FLIP_CARD_TEXT_MAX_LENGTH = 120`, `FLIP_CARD_ALT_MAX_LENGTH = 200`; colours/sizes reuse `BUTTON_COLORS` / `BUTTON_SIZES`.
