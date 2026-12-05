# Data Model: Lesson Page Images

Migration `V40__lesson_images.sql`.

## `lesson_images` (new) — the library

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK, default `gen_random_uuid()` | Also the public identifier in URLs |
| `file_name` | VARCHAR(255) NOT NULL | Original name, sanitized (path stripped, control chars removed); display only |
| `content_type` | VARCHAR(20) NOT NULL | One of `image/jpeg`, `image/png`, `image/webp`, `image/gif` (CHECK); set from sniffed bytes |
| `byte_size` | INT NOT NULL | `CHECK (byte_size BETWEEN 1 AND 5242880)` |
| `data` | BYTEA NOT NULL | The file; never selected by list/usage queries |
| `version` | INT NOT NULL DEFAULT 1 | Incremented on every file replace; part of public URLs |
| `created_at` / `updated_at` | TIMESTAMPTZ NOT NULL DEFAULT now() | |

Index: `lesson_images_created_idx ON (created_at DESC)` for the newest-first list.

## `lesson_page_blocks` (changed)

- `image_id UUID NULL REFERENCES lesson_images(id) ON DELETE RESTRICT`
- `type` check widened: `CHECK (type IN ('TEXT','IMAGE'))` (drop and re-add `lesson_page_blocks_type_check`)
- `CHECK ((type = 'IMAGE') = (image_id IS NOT NULL))`
- Index `lesson_page_blocks_image_idx ON (image_id) WHERE image_id IS NOT NULL` (usage counts, in-use lookups)

`content` for `IMAGE` blocks: `{"alt": string ≤ 200, "caption": string ≤ 200}`, both always present (`""` when empty). Normalization: trim, strip control characters, collapse nothing else; plain text only (rendered as React text, never HTML). Empty `alt` = decorative image.

## Relationships and lifecycle

```
lesson_images 1 ──< lesson_page_blocks (image_id, RESTRICT)
lesson_pages  1 ──< lesson_page_blocks (CASCADE, unchanged)
```

- Delete block / page / lesson → block rows go; `lesson_images` untouched (FR-012).
- Delete library image → allowed only with zero referencing blocks; otherwise 409 naming up to 5 usages (lesson › page).
- Replace file → same row, new `data`/`content_type`/`byte_size`/`file_name`, `version + 1`, `updated_at = now()`; every referencing block shows it automatically.
- Swap block's image → `UPDATE … SET image_id` under the page lock; position unchanged.
- Block limit (30) and contiguous positions: unchanged, enforced by the existing page-row lock.

## Derived values

- `usageCount` (library list) = `count(*)` of blocks with that `image_id`.
- Public image block `content` = stored `{alt, caption}` + `imageId` + `version` (joined at read time).
