# Implementation Plan: Face-to-Face Scene Activity

**Branch**: `099-face-to-face-scene` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/099-face-to-face-scene/spec.md`

## Summary

A new lesson-page activity in which the learner talks in person with Paula, Martin or Chica. It is a new block type, `SCENE`, that stores a conversation exactly as a chat does, with a character instead of a contact name. The chat's rules for messages, replies, checking, segments and clips are shared, not copied. The new parts are the scene's view, a learner-controlled pace (**Continuar**), a character picker and three drawings taken from the lesson picture kit.

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19; Node.js 22+ for the lesson content tool

**Primary Dependencies**: existing only (Spring JDBC, Flyway, Jackson, react-i18next, Tailwind/Shadcn)

**Storage**: PostgreSQL 18; the scene in the existing `content` JSONB; migration `V74`

**Testing**: `./gradlew test` with `kuky_test`; front-end lint, build and browser scenarios (no unit-test runner)

**Target Platform**: Linux server; current desktop and mobile browsers, including Safari on iOS

**Project Type**: web application (`back-end/` + `front-end/`) plus the `content/` tool

**Performance Goals**: feedback within 1 second of sending a reply (SC-003)

**Constraints**: right replies never sent early (SC-005); usable at 360 pixels wide (SC-006); chats behave exactly as before (SC-007); Java and TypeScript rules stay identical

**Scale/Scope**: up to 10 lines per scene and 100 blocks per page; 3 characters; 3 locales

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table, column, endpoint or dependency. Code is shared only where the scene is a second, present user of it. |
| II. Component-Driven UI | Pass. Named components for the scene, its bubbles and the character, shared by the public page, preview and builder. |
| III. Evolution-Ready Architecture | Pass. API calls stay in `lib/pageBlocks.ts` and conversation rules in `lib/chatActivity.ts`. |
| Workflow: browser verification | Pass. Planned in [quickstart.md](quickstart.md). |

**After design**: still passes; no violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/099-face-to-face-scene/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md
│   └── authoring-formats.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
back-end/src/main/
├── resources/
│   ├── db/migration/V74__scene_blocks.sql         # NEW: wider type and nesting checks
│   └── activity-import/
│       ├── instructions.md                        # SCENE kind; scene or chat
│       └── examples/scene.json                    # NEW
└── java/com/kuky/backend/lessons/
    ├── model/PageBlock.java                       # publicContent(), clip versions
    ├── repository/
    │   ├── PageBlockRepository.java               # clip versions of scenes
    │   └── LessonAudioRepository.java             # uses inside scenes
    └── service/
        ├── ChatContent.java                       # normalizeMessages, messageProblems made shareable
        ├── SceneContent.java                      # NEW: character, problems, public view
        ├── PageBlockService.java                  # create, update, check, reveal for both types
        ├── PublicPageAssembler.java               # opening, or hidden when incomplete
        ├── PageLayout.java                        # not inside groups
        └── ActivityImport.java, ActivityImportInstructions.java
back-end/src/test/java/com/kuky/backend/lessons/
├── SceneContentTest.java, SceneBlockIntegrationTest.java  # NEW
└── PageBlockPublicContentTest, PageLayoutTest, TheoryBlocksTest,
    LessonAudioIntegrationTest, ActivityImportTest

front-end/src/
├── assets/characters/{paula,martin,chica}.svg     # NEW, generated
├── lib/
│   ├── pageBlocks.ts                              # SceneBlock types, SCENE_CHARACTERS, API calls
│   ├── chatActivity.ts                            # messageProblems, sceneProblems; actions for both
│   ├── pageAudio.ts, pageProgress.ts              # mute control; Continuar of the page
│   └── activityImport.ts                          # summary
├── components/lessons/
│   ├── SceneBlockView.tsx                         # NEW: stage, reply area, conversation at the end
│   ├── SceneBubble.tsx                            # NEW: speech bubble and its audio line
│   ├── SceneCharacter.tsx                         # NEW: drawing and name; also used by the picker
│   ├── useChat.ts                                 # paced option, goOn()
│   ├── ChatReplyArea.tsx                          # look: chat or scene
│   └── BlockRenderer.tsx
├── components/admin/lessons/
│   ├── ConversationEditor.tsx                     # NEW: fields shared by both editors
│   ├── ChatEditor.tsx                             # thin: contact name
│   ├── SceneEditor.tsx                            # NEW, thin: character picker
│   ├── ChatBlockCard.tsx, ChatPreview.tsx         # used by both types
│   └── PageContentEditor.tsx                      # add, edit, delete; never in groups
└── i18n/locales/{es,en,ro}.ts

content/
├── art/characters.mjs                             # NEW: writes the three SVG files from kit.mjs
├── lib/blocks.mjs, compile.mjs, decompile.mjs     # scene()
├── lib/export.mjs                                 # clips used by scenes
└── lesson.mjs                                     # imports in new files, tracker label
.claude/skills/lesson-content/SKILL.md             # scene in the activity table
.claude/rules/lesson-activities.md, lesson-pages.md
```

**Structure Decision**: existing layout. The only new folder is `assets/characters/`.

## Design Notes

- **Two types, one test for them.** Code that asks "is this a chat?" about messages or clips must accept both types: one `isConversation(type)` in Java, and `type IN ('CHAT', 'SCENE')` in SQL. `content/lib/export.mjs` has its own SQL and needs it too.
- **Playable depends on the type.** `checkChat`, `reveal` and the public page must not call `ChatContent.isPlayable` for a scene: it has no contact, so it would always answer 404.
- **Clip protection has no foreign key.** A query that misses scenes would let a clip in use be deleted. Test draft only, published only, and after discard, as for chats.
- **The type lists are scattered.** `PageLayout`, `PageBlock.publicContent`, `pageProgress.ts` and two lists in `PageContentEditor.tsx` name every activity type. Missing `publicContent` would send the whole scene, answers included, on any path without the assembler, so it gets its own test.
- **The chat must not change.** Its editor, card, hook and reply area are touched. `paced` and `look` default to the chat's behaviour, and quickstart section 6 checks it.
- **Layout.** From top to bottom: the learner's last reply on the right, the character's bubble with its tail pointing down, the character, then the reply area or **Continuar**. When the learner has the last word, their reply shows below the character instead, so what is on screen always reads in order. The bubble is above the drawing in the normal flow, so it can grow without covering the face.
- **Steady height.** The bubble area has a minimum height, so short and long lines do not make the controls jump. The final conversation scrolls inside a maximum height.
- **Look.** Colours come from the site's theme, light and dark, with none of the chat's green, wallpaper, ticks or font. The character stands on a plain light panel, because the drawings are made for light backgrounds.
- **Focus.** After **Continuar** or a right reply, focus moves to the next control (first option, text field or **Continuar**), or to the conversation at the end. As in the chat, never on load and never when the learner is elsewhere on the page.
- **Names.** The drawing is decorative (`alt=""`); the visible name and the hidden speaker prefix carry the meaning.
- **Type stripping.** The lesson tool runs `chatActivity.ts` and `pageBlocks.ts` directly in Node, so they must not import the SVG files. `SceneCharacter.tsx` does.
- **Uncommitted work.** The branch started with uncommitted chat changes (open endings and `{país}`) that FR-008 relies on. Commit them before the first task.

## Delivery Order

1. Back-end: migration, `ChatContent` split, `SceneContent`, create and update, public page, check and reveal, clip uses, with tests.
2. Character drawings; front-end types and rules; paced hook; the scene view with options and **Continuar** (US1).
3. `ConversationEditor`, scene editor, card and preview (US2), plus `scene()` in the lesson files. **Minimum useful release.**
4. Audio lines: speaking state, stopping on the next line, playing from the final conversation (US3).
5. Written replies and **Mostrar respuesta** in the scene's look (US4).
6. Audio in the lesson files and export, and the JSON import (US5).
7. Translations check, rules files, skill guide and browser verification, including existing chats.

Basic lesson-file support belongs to step 3: without it, `pull` and `show` fail on any page with a scene.

## Complexity Tracking

No violations.
