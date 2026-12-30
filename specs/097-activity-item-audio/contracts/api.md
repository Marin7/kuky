# API Contract: Audio on Activity Items

No new endpoint, status or error code. Three more block types accept and return the audio fields that `BUTTON` and `FLIP_CARD` already have (feature 081).

## Writing (teacher only)

`POST /api/v1/admin/lesson-pages/{id}/blocks` and `PUT /api/v1/admin/lesson-page-blocks/{id}`

`content` of `TEXT`, `IMAGE` and `TEXT_INPUT` may include `audioId`:

```json
{ "type": "TEXT", "content": { "type": "doc", "content": [], "audioId": "<uuid>" } }
{ "type": "IMAGE", "imageId": "<uuid>", "content": { "alt": "un gato", "caption": "", "audioId": "<uuid>" } }
{ "type": "TEXT_INPUT", "content": { "label": "Escribe lo que oyes", "audioId": "<uuid>" } }
```

(The `TEXT` document is abbreviated; it must still contain visible text.)

| `audioId` | Result |
|-----------|--------|
| UUID of a library clip | attached |
| absent or `null` | no clip; on `PUT`, an existing clip is removed |
| unknown UUID | `404 LESSON_AUDIO_NOT_FOUND` |
| not a UUID string | `422`, as for buttons |

Other block types keep ignoring the key.

## Reading

Every response that carries block content (admin list, preview, public lesson) adds both fields when the block has a clip, and neither when it has none:

```json
{ "content": { "label": "Escribe lo que oyes", "audioId": "<uuid>", "audioVersion": 1 } }
```

The clip's library name never appears in public responses.

## Changed behaviour

- `DELETE /api/v1/admin/lesson-audio/{id}` also answers `409 LESSON_AUDIO_IN_USE` when a text, picture or text box uses the clip.
- `POST /api/v1/lesson-page-blocks/{id}/check` for `SORT`: two items that look the same but have different clips are no longer interchangeable.
- `CLASSIFY`: two such items may belong to different categories.

# UI Contract: the sound icon

| Rule | Detail |
|------|--------|
| Shown for | `TEXT`, `IMAGE`, `TEXT_INPUT` with a clip, always; `BUTTON` with a clip when it has `activityId` |
| Element | a real `<button type="button">`, sibling of the item, at least 36 × 36 px outside slides |
| Name | "Escuchar: {item}" or "Detener: {item}" |
| Click, Enter, Space | toggles the clip; the event never reaches the item, its category frame or the drag handling |
| Never disabled | also when the item is locked, placed or solved |
| No clip, or no page audio player around | only the item is rendered, with its markup unchanged |

# Lesson file contract (`content/`)

`img`, `box`, `text` and `raw` accept `audio: "<library name>"`, as `btn` and `card` do. `pull` writes it back.
