# API Contract: Lesson Page Audio

Error shape unchanged: `{"error":"ERROR_CODE","message":"..."}`. New codes: `LESSON_AUDIO_NOT_FOUND` (404), `LESSON_AUDIO_IN_USE` (409), `INVALID_LESSON_AUDIO` (422) — add to `contracts/api.md` and `GlobalExceptionHandler`.

## 1. Audio library (teacher only, under `/api/v1/admin/**`)

`LessonAudioResponse`:

```json
{
  "id": "<uuid>",
  "name": "el perro",
  "fileName": "el-perro.mp3",
  "contentType": "audio/mpeg",
  "byteSize": 48213,
  "durationMs": 1240,
  "version": 1,
  "usageCount": 2,
  "createdAt": "2026-12-07T10:00:00Z",
  "updatedAt": "2026-12-07T10:00:00Z"
}
```

`durationMs` may be `null`.

### `GET /api/v1/admin/lesson-audio?page=N`

Newest first, 24 per page. `page` parsed leniently (bad/out of range → clamped, never 400).
`200` → `{ "items": [LessonAudioResponse…], "page": 1, "pageSize": 24, "total": 37 }`

### `POST /api/v1/admin/lesson-audio` (multipart)

Parts: `file` (required), `durationMs` (optional integer, browser-measured).
`201` → `LessonAudioResponse` (name = file name without extension).
`422 INVALID_LESSON_AUDIO` — missing/empty file, over 10 MB, or not MP3/AAC/M4A/OGG/WAV by content.

### `PUT /api/v1/admin/lesson-audio/{id}/file` (multipart)

Same parts. Replaces the recording, `version + 1`, keeps `name`.
`200` → `LessonAudioResponse` · `404 LESSON_AUDIO_NOT_FOUND` · `422 INVALID_LESSON_AUDIO`.

### `PUT /api/v1/admin/lesson-audio/{id}`

Body `{ "name": "el perro" }` (`@NotBlank`, ≤ 100 after trim).
`200` → `LessonAudioResponse` · `400 VALIDATION_ERROR` · `404 LESSON_AUDIO_NOT_FOUND`.

### `DELETE /api/v1/admin/lesson-audio/{id}`

`204` · `404 LESSON_AUDIO_NOT_FOUND` · `409 LESSON_AUDIO_IN_USE` with message
`"Este audio se usa en: Lección 1 › Página 2, Saludos › Página 1"` (≤ 5 places; draft or published).

## 2. Public recording bytes

### `GET /api/v1/lesson-audio/{id}/content?v={version}` — `permitAll` in `SecurityConfig`

| Request | Response |
|---------|----------|
| no `Range` | `200`, full body, `Accept-Ranges: bytes` |
| `Range: bytes=a-b` | `206 Partial Content`, `Content-Range: bytes a-b/total` |
| unsatisfiable range | `416` |
| `If-None-Match: "{id}-{version}"` | `304` |
| unknown id | `404 LESSON_AUDIO_NOT_FOUND` |

Always: `Content-Type` = stored sniffed type, `Cache-Control: max-age=31536000, public, immutable`, `ETag: "{id}-{version}"`, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`. The `v` parameter only busts caches; it is not checked.

## 3. Block content (existing endpoints, no new endpoint)

`POST /api/v1/admin/lesson-pages/{pageId}/blocks` and `PUT /api/v1/admin/lesson-page-blocks/{id}` accept an optional `audioId` **inside `content`** for `BUTTON` and `FLIP_CARD`:

```json
{ "type": "BUTTON", "content": { "label": "Escucha", "color": "blue", "size": "MEDIUM", "audioId": "<uuid>" } }
```

```json
{ "content": {
    "front": { "kind": "IMAGE", "imageId": "<uuid>", "alt": "Un perro", "label": "" },
    "back":  { "kind": "TEXT", "text": "el perro" },
    "color": "primary", "size": "MEDIUM",
    "audioId": "<uuid>" } }
```

- Omitted / `null` → no audio (an update without it removes the audio).
- Unknown clip → `404 LESSON_AUDIO_NOT_FOUND`; not a UUID string → `422 VALIDATION_ERROR`.
- Other block types: the key is dropped by their normalizers (never stored).
- Audio edits mark the page draft as changed (as every block edit does).

### Responses

Admin block responses, `GET /admin/lesson-pages/{id}/preview` and the public `GET /api/v1/lessons/{id}` return, on a BUTTON / FLIP_CARD with audio:

```json
"content": { "label": "Escucha", "color": "blue", "size": "MEDIUM", "audioId": "<uuid>", "audioVersion": 2 }
```

Blocks without audio omit both keys (unchanged shape). Public lesson data is the **published** version, so new or changed audio appears to visitors only after `POST /admin/lesson-pages/{id}/publish`; discard restores the published `audio_id`.

## 4. Front-end client (`front-end/src/lib/lessonAudio.ts`)

```ts
export const LESSON_AUDIO_MAX_BYTES = 10 * 1024 * 1024;
export const LESSON_AUDIO_ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,audio/x-wav,.mp3,.m4a,.aac,.ogg,.oga,.wav";
export function lessonAudioUrl(id: string, version: number): string; // /lesson-audio/{id}/content?v=
export function lessonAudioFileProblem(file: File): "tooLarge" | "badType" | null;
export function measureDurationMs(file: File): Promise<number | null>;
export const listLessonAudio: (page: number) => Promise<LessonAudioPage>;
export const uploadLessonAudio: (file: File, durationMs: number | null) => Promise<LessonAudio>;
export const replaceLessonAudioFile: (id: string, file: File, durationMs: number | null) => Promise<LessonAudio>;
export const renameLessonAudio: (id: string, name: string) => Promise<LessonAudio>;
export const deleteLessonAudio: (id: string) => Promise<void>;
```

`ButtonBlockContent` and `FlipCardContent` (`lib/pageBlocks.ts`) gain `audioId?: string | null; audioVersion?: number`.

## 5. UI contract (visitor)

| Element | Role / name | Behaviour |
|---------|-------------|-----------|
| `AudioMuteToggle` | `button`, `aria-pressed={muted}`, label "Silenciar audio" / "Activar audio" | Only when `pageHasAudio(blocks)`; in the title line left of the close X (and beside the page title in Vista previa). Muting stops playback at once. |
| Button with audio | existing button; name gets ", con audio" | Click toggles its clip (play from start / stop if it is playing) + existing behaviour. |
| Flip card with audio | existing `button aria-pressed`; name gets ", con audio" | Every turn plays its clip from the start + existing flip. |
| `AudioMark` | decorative (`aria-hidden`) | Speaker icon; playing indicator (static under `motion-reduce`); brief failure hint. |
