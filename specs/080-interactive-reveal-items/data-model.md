# Data Model: Interactive Flip Cards

## Migration `V59__flip_card_blocks.sql`

```text
lesson_page_blocks
  + front_image_id UUID NULL  REFERENCES lesson_images(id) ON DELETE RESTRICT
  + back_image_id  UUID NULL  REFERENCES lesson_images(id) ON DELETE RESTRICT
  ~ lesson_page_blocks_type_check     : add 'FLIP_CARD'
  + lesson_page_blocks_card_images_check :
        type = 'FLIP_CARD' OR (front_image_id IS NULL AND back_image_id IS NULL)
  + partial indexes on front_image_id / back_image_id WHERE NOT NULL
  (group_no_nesting_check unchanged: a FLIP_CARD may have a parent group)

lesson_page_published_blocks           (mirror, spec 079 — no type CHECK)
  + front_image_id UUID NULL  REFERENCES lesson_images(id) ON DELETE RESTRICT
  + back_image_id  UUID NULL  REFERENCES lesson_images(id) ON DELETE RESTRICT
  + the same two partial indexes
```

No backfill: no existing row is a card. `PageBlockRepository.BLOCK_COLUMNS` (used by publish/discard `INSERT … SELECT`) gains both columns, so publish and discard copy them.

## Entity: Interactive card (`lesson_page_blocks` row, `type = 'FLIP_CARD'`)

| Field | Where | Rules |
|---|---|---|
| `id`, `lesson_page_id`, `parent_block_id`, `display_order`, `row_index` | existing columns | Same as every leaf block: top level (rows of 1–3) or child of a GROUP (rows of 1–2); counts toward the 100-block page limit and the 10-child group limit. |
| `front_image_id` | new column | Set iff `content.front.kind = "IMAGE"`; must reference an existing library image. |
| `back_image_id` | new column | Set iff `content.back.kind = "IMAGE"`; must reference an existing library image. |
| `content.front.kind` | JSONB | `"ICON"` \| `"IMAGE"` |
| `content.front.icon` | JSONB | Only for ICON: one of `info, lightbulb, question, book, star, eye, message, search, sparkles, puzzle` (default `lightbulb`). |
| `content.front.alt` | JSONB | Only for IMAGE: plain text 0–200 (empty = decorative). |
| `content.front.label` | JSONB | Plain text 0–60, both kinds. |
| `content.back.kind` | JSONB | `"TEXT"` \| `"IMAGE"` |
| `content.back.text` | JSONB | Only for TEXT: plain text 1–120 (0 allowed only when the card is created). |
| `content.back.alt` | JSONB | Only for IMAGE: plain text 0–200. |
| `content.color` | JSONB | `primary \| blue \| green \| amber \| red \| slate` (= `ButtonContent.COLORS`), default `primary`. |
| `content.size` | JSONB | `SMALL \| MEDIUM \| LARGE` (= `ButtonContent.SIZES`), default `MEDIUM`. |

Plain text = trimmed, control characters removed, no markup interpreted (rendered as React text).
Fields that do not belong to the chosen `kind` are dropped by the normalizer; switching a side's kind clears its image column.

### Derived: complete / incomplete

`complete` ⇔ back is `TEXT` with ≥ 1 character **or** `IMAGE` with `back_image_id` set, **and** (front is `ICON` **or** `front_image_id` set). Only a freshly created card can be incomplete (every update must be complete). Incomplete cards are left out of the public lesson view and the draft preview, and so never gate Continuar.

### Lifecycle

```text
create (defaults, back text "") ──► incomplete draft ──update (valid)──► complete draft
complete draft ──Publicar──► copied to lesson_page_published_blocks (same id, same image columns)
delete card ──► row removed (images stay in the library)
delete library image ──► refused (FK RESTRICT / usage check) while any draft or published card uses it
replace library image file ──► version+1 → card URLs change automatically (joined at read time)
```

## Entity: Library picture (existing `lesson_images`)

Unchanged. Usage lookup (`LessonImageRepository.findUsages`) additionally matches `front_image_id` / `back_image_id` in both block tables, so the "in use" message names lesson › page for cards too.

## Client-only state: turned cards (not stored)

`PageCompletionContext.doneIds` already holds "activities done this visit"; a card's id is added the first time it is turned. Per-card `showingBack` is local `useState` in `FlipCardBlockView`. Both reset on reload or page change (provider keyed by `page.id`).

## Read model (`PageBlock` record)

`PageBlock` gains `frontImageId`, `frontImageVersion`, `backImageId`, `backImageVersion` (the select joins `lesson_images` twice: `fi`, `bi`). `viewContent()` for `FLIP_CARD` re-inserts `imageId` and `version` into `front` / `back` when their kind is `IMAGE`; `publicContent()` returns `viewContent()` (not secret).
