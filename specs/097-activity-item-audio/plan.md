# Implementation Plan: Audio on Activity Items

**Branch**: `097-activity-item-audio` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/097-activity-item-audio/spec.md`

## Summary

Texts, pictures and text boxes on lesson pages can carry a clip from the existing audio library, played by a separate sound icon. Audio buttons inside activities get the same icon and no longer play when clicked. The back-end change is small: one migration that widens a check, two more places that recognise the types, and an item identity key that includes the clip. Most of the work is in the front-end, where one wrapper component places the icon beside the item in every activity type.

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19; Node.js 22 for the lesson content tool

**Primary Dependencies**: existing only (Spring JDBC, Flyway, dnd-kit, TipTap, react-i18next, Tailwind/Shadcn)

**Storage**: PostgreSQL 18; existing `audio_id` columns, migration `V72`

**Testing**: `./gradlew test` with `kuky_test`; front-end lint, build and browser scenarios (no unit-test runner)

**Target Platform**: Linux server; current desktop and mobile browsers, including Safari on iOS

**Project Type**: web application (`back-end/` + `front-end/`) plus the `content/` tool

**Performance Goals**: a clip starts within 1 second of the click (SC-002); clips are fetched only when first played

**Constraints**: the icon never changes activity state (SC-003); pages without audio render as today (SC-005); Java and TypeScript item keys stay identical

**Scale/Scope**: up to 100 blocks per page; 8 activity types; 3 locales

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table, endpoint, dependency or audio player; everything from feature 081 is reused. |
| II. Component-Driven UI | Pass. Two new named components, `ItemAudioButton` and `ItemWithAudio`, used by every item type. |
| III. Evolution-Ready Architecture | Pass. API calls stay in `lib/pageBlocks.ts`; components only receive content. |
| Workflow: browser verification | Pass. Planned in [quickstart.md](quickstart.md). |

**After design**: still passes; no violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/097-activity-item-audio/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
back-end/src/main/
├── resources/db/migration/V72__activity_item_audio.sql   # NEW: wider type check
└── java/com/kuky/backend/lessons/
    ├── model/PageBlock.java              # viewContent(): audio fields on TEXT, IMAGE, TEXT_INPUT
    └── service/
        ├── BlockAudio.java               # accepts() the three types
        └── SortContent.java              # itemKey(): clip suffix
back-end/src/test/java/com/kuky/backend/lessons/
├── BlockAudioTest.java, BlockAudioIntegrationTest.java   # existing "other types" cases change
├── PageBlockPublicContentTest.java
└── SortContentTest.java, ClassifyContentTest.java, SortBlockIntegrationTest.java

front-end/src/
├── lib/
│   ├── pageBlocks.ts                     # audio fields on the 3 content types; saves send audioId
│   ├── pageAudio.ts                      # pageHasAudio counts them
│   └── sortActivity.ts                   # sortItemKey: clip suffix
├── components/lessons/
│   ├── ItemAudioButton.tsx               # NEW: the sound icon
│   ├── ItemWithAudio.tsx                 # NEW: item + icon, or just the item
│   ├── BlockRenderer.tsx                 # wraps texts, pictures, text boxes, linked buttons and images
│   ├── LinkedItemButton.tsx              # drag item
│   ├── MatchingItem.tsx, FindErrorsItem.tsx
│   └── SortItem.tsx, ClassifyItem.tsx, SortItemContent.tsx
├── components/admin/lessons/
│   ├── TextBlockEditor.tsx, ImageBlockEditor.tsx, TextInputBlockEditor.tsx   # AudioAttachmentField
│   └── PageContentEditor.tsx             # passes audioId through create and save
└── i18n/locales/{es,en,ro}.ts            # icon labels, editor hints

content/lib/compile.mjs, content/lib/decompile.mjs    # audio on text, picture, box
.claude/skills/lesson-content/SKILL.md                # block table
.claude/rules/lesson-pages.md, lesson-activities.md   # feature notes
```

**Structure Decision**: existing layout. No new package or folder.

## Design Notes

- **One wrapper, applied per item type.** `ItemWithAudio` takes `blockId`, `content` and the item's visible name. Without a clip or a page audio player it returns its children untouched, so existing markup does not change.
- **Placement.** The icon sits to the right of the item, vertically centred, outside its frame. The item may shrink; the icon may not. It uses the existing `AudioMark` for the idle, playing and failed looks.
- **Spacing risk.** Groups remove margins with a selector that reaches exactly the block element (`[&>*>*>*]:my-0`). The wrapper becomes that element, so it must carry the block's outer margin itself and clear its child's.
- **Moving items.** In sort, the icon belongs to the block currently shown in the place, not to the place. In classify it goes inside `ClassifyDraggable`, so it follows the item into the category; the outline left behind has no icon. Dragged copies have none either.
- **Drag targets.** A text box used as a drop target gets the icon beside it. A placed word shows only its label there; its clip stays available on the original item.
- **Choice feedback.** The feedback under the last answer stays outside the wrapper.
- **Builder.** Linked buttons without a running activity (builder cards) also use the icon, so all linked items look alike to the teacher.
- **Text editor.** The clip is kept beside the TipTap document, not in it, and counts as an unsaved change on its own. New texts can be created with a clip. A picture is created straight from the library, so its clip is added by editing it.
- **Every save sends `audioId`.** A save without it removes the clip. This is the main regression risk for existing editors.

## Delivery Order

1. Back-end: migration, accepted types, response fields, item key, tests.
2. Front-end types, saves, editors and mute detection (US2).
3. Icon and wrapper for texts, pictures and text boxes across the activity types (US1).
4. Buttons inside activities (US3).
5. Content tool, translations, rules files, browser verification.

## Complexity Tracking

No violations.
