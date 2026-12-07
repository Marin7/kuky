# Contracts: Optional Translations of Lesson Page Texts

No new endpoints. Every change is an **optional field** on an existing request or response. Error format is unchanged: `{"error":"VALIDATION_ERROR","message":"…"}`. A translation rule failure is an `IllegalArgumentException`, so it returns **422**; bean validation on the page request returns **400**.

`Translations` below is the shape from [data-model.md](../data-model.md): `{"ro"?: {field: value}, "en"?: {field: value}}`.

## Admin (teacher only, `/api/v1/admin/**`)

### `PUT /api/v1/admin/lesson-pages/{id}`: page details

```json
{
  "title": "Los colores",
  "description": "Aprende los colores básicos",
  "translations": {
    "ro": { "title": "Culorile", "description": "Învață culorile de bază" },
    "en": { "description": "Learn the basic colours" }
  }
}
```

- `translations` is optional. If it is absent or `null`, the page has no translations afterwards.
- 422: a translation over its limit, or a `description` translation while `description` is empty.
- The response (`LessonPageAdminResponse`) adds `"translations": Translations | null` (draft).
- A change marks the page `CHANGED` (or keeps it `DRAFT`).

### `POST /api/v1/admin/lesson-pages/{id}/blocks` and `PUT /api/v1/admin/lesson-page-blocks/{id}`

`translations` travels **inside `content`**, like `audioId`. It is stored in its own column and never in `content`.

```json
// TEXT
{ "content": { "type": "doc", "content": [ … ],
               "translations": { "ro": { "doc": { "type": "doc", "content": [ … ] } } } } }

// ACTIVITY / FILL_ANSWER / MULTI_BLANK / MATCHING / DRAG_DROP_LINKED
{ "content": { "prompt": "¿De qué color es el cielo?", "explanation": "El cielo es azul.", …,
               "translations": { "ro": { "prompt": "Ce culoare are cerul?", "explanation": "Cerul este albastru." },
                                 "en": { "prompt": "What colour is the sky?" } } } }

// FLIP_CARD
{ "content": { "front": { "kind": "ICON", "icon": "lightbulb", "label": "Pista" },
               "back": { "kind": "TEXT", "text": "el cielo" }, "color": "primary", "size": "MEDIUM",
               "translations": { "en": { "label": "Hint" } } } }
```

- An `update` without `content.translations` clears the block's translations, so editors always send the current set.
- Other block types ignore the key.
- 422: an unknown field type (not a string or object), over the limit, an empty original, or an invalid rich text.
- Responses (`PageBlockAdminResponse`, also children inside a group) add `"translations": Translations | null`.

### `GET /api/v1/admin/lesson-pages/{id}` and `GET …/blocks`

These carry the draft `translations` on the page and on every block.

### `GET /api/v1/admin/lesson-pages/{id}/preview`

This has the public shape built from the draft, with **full** translations, including `explanation`, because preview checks run locally.

### `POST …/publish` and `POST …/discard`

The request and response are unchanged. Translations are copied with the rest of the page.

## Public (everyone)

### `GET /api/v1/lessons/{id}`

Each page adds the published `translations` (`title`, `description`). Each block adds `translations`, omitted when empty:

| Block type | `translations` fields sent |
|---|---|
| TEXT | `doc` |
| FLIP_CARD | `label`, `text` |
| ACTIVITY, FILL_ANSWER, MULTI_BLANK, MATCHING, DRAG_DROP_LINKED | `prompt` **only** |
| others | — |

```json
{
  "id": "…", "title": "Los colores", "description": "Aprende los colores básicos",
  "translations": { "ro": { "title": "Culorile", "description": "Învață culorile de bază" } },
  "blocks": [
    { "id": "…", "type": "ACTIVITY", "row": 1, "content": { "prompt": "¿De qué color es el cielo?" },
      "translations": { "ro": { "prompt": "Ce culoare are cerul?" } } }
  ]
}
```

### `POST /api/v1/lesson-page-blocks/{id}/check`

The request is unchanged. The response adds `explanationTranslations` **only when `explanation` is present**:

```json
{ "correct": true, "explanation": "El cielo es azul.",
  "explanationTranslations": { "ro": "Cerul este albastru." } }
```

A wrong answer is unchanged (`{"correct": false}` plus `results` where applicable), with no translations.

### `POST /api/v1/lesson-page-blocks/{id}/reveal`

The response adds `explanationTranslations` under the same rule as check.

## UI contract

| Element | Contract |
|---|---|
| `LanguageSwitch` | In the lesson title line, before `AudioMuteToggle` and the close X, on `/lecciones/{id}` (regular and theory) and `/panel/vista-previa/{pageId}`. Rendered only when `pageLanguages(page)` is non-empty. Closed: an icon button with the flag of the effective language, `aria-label` = "Idioma del texto: <native name>" (i18n). Open: a radio list of Español + offered languages, each with an SVG flag and its native name. Keyboard: Enter/Space opens, arrows move, Escape closes. |
| Language lifetime | `selected` persists across pages of the same lesson; another lesson or a reload → `es`. Pages without that language show Spanish, and the switch then shows Español as effective. |
| Translated text | Rendered in place of the original, wrapped or attributed with `lang="ro"` / `lang="en"`. Untranslated texts stay Spanish. No remount: typed answers, selections, turned cards, check results and mute state survive a switch. |
| Explanations | Shown in the effective language, from the `explanationTranslations` kept with the check/reveal result; they follow later switches without a new request. |
| `TranslationFields` (builder) | Under each translatable field: a collapsible **Traducciones** section with **Rumano** / **Inglés** tabs. Collapsed by default when empty; the header shows "RO · EN" for filled languages. Disabled with a hint while the Spanish original is empty. Plain fields have `maxLength` and a counter; the text block uses the same rich-text toolbar. |
| Emptying an original | Before saving, an inline warning "Se eliminarán las traducciones de este texto." The confirmed save sends no translations for that field. |
| `TranslationBadge` | On builder block cards with translations: "RO", "EN" or "RO · EN". |
