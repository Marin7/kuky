# Data Model: Audio on Activity Items

No new table or column.

## Migration `V72__activity_item_audio.sql`

Replace the check on the draft table:

| Table | Constraint | Allowed types with `audio_id` |
|-------|-----------|-------------------------------|
| `lesson_page_blocks` | `lesson_page_blocks_audio_type_check` | `BUTTON`, `FLIP_CARD`, **`TEXT`**, **`IMAGE`**, **`TEXT_INPUT`** |

`lesson_page_published_blocks` has no such check and is untouched. Existing rows all satisfy the wider rule.

## Page block (existing)

| Field | Rule |
|-------|------|
| `audioId` | Optional; must exist in `lesson_audio`. Allowed for the five types above; ignored for the others |
| `audioVersion` | Read only; the clip's version, used in its URL |

- At most one clip per block (FR-001).
- A clip never makes an otherwise invalid block valid: a text needs visible text, a picture its image, a button its label (FR-020). The existing validation stays as it is.
- Linking, unlinking and moving do not touch `audio_id`. Deleting a block leaves the clip in the library.
- Publish copies `audio_id`; discard restores it.

## Item identity key

Used by sort (interchangeable items) and classify (identical items in different categories). Java and TypeScript must match.

| Type | Key without audio (unchanged) | With audio |
|------|-------------------------------|------------|
| `BUTTON` | `BUTTON:label` | key + `\|audio:<audioId>` |
| `TEXT` | `TEXT:plain text` | same suffix |
| `IMAGE` | `IMAGE:imageId\|alt` | same suffix |

Effect: a sort activity whose items all read "Escucha" is playable once at least two have different clips.

## Icon state (browser only, not stored)

| State | When | Click |
|-------|------|-------|
| idle | nothing playing from this item | plays from the start; other clips stop |
| playing | this item's clip is playing or loading | stops |
| failed | playback failed, for about 2 seconds | tries again |

While the page is muted, a click does nothing. Moving or locking the item does not change the state.
