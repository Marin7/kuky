# Implementation Plan: Chat Conversation Activity

**Branch**: `098-chat-conversation-activity` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/098-chat-conversation-activity/spec.md`

## Summary

A new lesson-page activity that looks like a phone chat. The learner answers a contact's text or audio messages by choosing one of 3 options or writing a reply. It is a new block type, `CHAT`, that holds the whole conversation in its own content instead of linking other blocks. The server sends the conversation piece by piece, so later messages and right replies never reach the page early. The existing check and reveal endpoints, audio library, page player and draft/publish flow are reused. The lesson files and the JSON import learn the new type.

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19; Node.js 22+ for the lesson content tool

**Primary Dependencies**: existing only (Spring JDBC, Flyway, Jackson, react-i18next, Tailwind/Shadcn)

**Storage**: PostgreSQL 18; the conversation in the existing `content` JSONB; migration `V73`

**Testing**: `./gradlew test` with `kuky_test`; front-end lint, build and browser scenarios (no unit-test runner)

**Target Platform**: Linux server; current desktop and mobile browsers, including Safari on iOS

**Project Type**: web application (`back-end/` + `front-end/`) plus the `content/` tool

**Performance Goals**: feedback within 1 second of sending a reply (SC-003)

**Constraints**: right replies and later messages never sent early (SC-005); usable at 360 pixels wide (SC-006); Java and TypeScript limits and completeness rules stay identical

**Scale/Scope**: up to 10 messages per chat and 100 blocks per page; 3 locales

## Constitution Check

*GATE: checked before research and again after design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table, column, endpoint, dependency or page-level provider. |
| II. Component-Driven UI | Pass. Named components for the chat, its bubbles and its reply area, shared by the public page, preview and builder. |
| III. Evolution-Ready Architecture | Pass. API calls stay in `lib/pageBlocks.ts` and chat rules in `lib/chatActivity.ts`. |
| Workflow: browser verification | Pass. Planned in [quickstart.md](quickstart.md). |

**After design**: still passes; no violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/098-chat-conversation-activity/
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
│   ├── db/migration/V73__chat_blocks.sql          # NEW: wider type and nesting checks
│   └── activity-import/
│       ├── instructions.md                        # CHAT kind
│       └── examples/chat.json                     # NEW
└── java/com/kuky/backend/lessons/
    ├── model/PageBlock.java                       # clip versions; publicContent(), viewContent()
    ├── repository/
    │   ├── PageBlockRepository.java               # clip versions of a chat
    │   └── LessonAudioRepository.java             # uses inside chats; row locks
    ├── dto/
    │   ├── CheckAnswerRequest.java                # step, option
    │   ├── CheckAnswerResponse.java               # next
    │   ├── RevealAnswerRequest.java               # NEW: step
    │   └── RevealAnswerResponse.java              # next
    ├── controller/LessonBlockCheckController.java # optional reveal body
    └── service/
        ├── ChatContent.java                       # NEW: normalize, problems, segments, check, views
        ├── PageBlockService.java                  # create, update, check, reveal
        ├── PublicPageAssembler.java               # opening, or hidden when incomplete
        ├── PageLayout.java                        # not inside groups
        ├── LessonAudioService.java                # lock before the use check
        └── ActivityImport.java, ActivityImportInstructions.java
back-end/src/test/java/com/kuky/backend/lessons/
├── ChatContentTest.java, ChatBlockIntegrationTest.java    # NEW
└── PageBlockPublicContentTest, PageLayoutTest, TheoryBlocksTest,
    LessonAudioIntegrationTest, ActivityImportTest, ActivityImportIntegrationTest

front-end/src/
├── lib/
│   ├── pageBlocks.ts                              # types, CHAT_* limits, API calls
│   ├── chatActivity.ts                            # NEW: problems, segments, local check and reveal
│   ├── pageAudio.ts, pageProgress.ts              # mute control; Continuar
│   └── activityImport.ts                          # summary
├── components/lessons/
│   ├── ChatBlockView.tsx, ChatBubble.tsx, ChatReplyArea.tsx, useChat.ts   # NEW
│   └── BlockRenderer.tsx
├── components/admin/lessons/
│   ├── ChatEditor.tsx, ChatMessageEditor.tsx      # NEW
│   ├── ChatBlockCard.tsx, ChatPreview.tsx         # NEW
│   └── PageContentEditor.tsx                      # add, edit, delete; never in groups
└── i18n/locales/{es,en,ro}.ts

content/
├── lib/blocks.mjs, compile.mjs, decompile.mjs     # chat()
├── lib/app.mjs                                    # loads chatActivity.ts
├── lib/export.mjs                                 # clips used by chats
└── lesson.mjs                                     # imports in new files, tracker label
.claude/skills/lesson-content/SKILL.md             # chat in the activity table
.claude/rules/lesson-activities.md, lesson-pages.md
```

**Structure Decision**: existing layout. No new package or folder.

## Design Notes

- **Public content is built, not filtered.** `PageBlock.publicContent()` returns only the prompt for a chat, as a safe default. `PublicPageAssembler` adds the contact, `hasAudio` and the opening through `ChatContent.publicView`. A path that forgets the assembler shows too little, never too much.
- **One segment function** serves the opening, a right check and a reveal, in Java and in `chatActivity.ts`. The builder and the draft preview use the local version, because the public endpoints know only the published page.
- **Clip protection has no foreign key.** The locks in [research.md](research.md#r5-several-clips-in-one-block) replace it, and every query that lists or counts clip uses must include chats. This is the main risk for data, so it gets its own integration tests: draft only, published only, and after discard.
- **Every save sends the whole conversation**, including `audioId` per message.
- **Reveal body.** It must stay optional, or **Mostrar respuesta** would break in every other activity.
- **Message pacing.** Messages that follow each other appear after a short pause, or at once with reduced motion. Completion is reported after the last one.
- **Scrolling.** The message list has a maximum height and scrolls by itself. New messages move that list only, never the page (`scrollTop`, not `scrollIntoView`), which also keeps slides still.
- **Focus.** After a right reply, focus moves to the new reply area, or to the message list at the end, because the control the learner used disappears.
- **Announcements.** The message list is a `role="log"` and each bubble starts with a visually hidden sender name.
- **Audio setting in the editor.** Text or audio is derived from the content and kept only while editing. An audio message saved without a clip reopens as an empty text message.
- **Type stripping.** The lesson tool runs `chatActivity.ts` directly in Node, so it may use only type syntax that can be erased, and `@/` imports.

## Delivery Order

1. Back-end core: migration, `ChatContent`, create and update, public page, check and reveal, with tests. Audio messages are included, because they share the content shape.
2. Clip uses and locks, with tests.
3. Front-end types and rules; the chat view with options (US1).
4. Editor, card and preview with options (US2), plus `chat()` in the lesson files. **Minimum useful release.**
5. Written replies and **Mostrar respuesta** (US3).
6. Audio messages in the editor and the view, and the mute control (US4).
7. Audio in the lesson files and export, and the JSON import (US5).
8. Translations check, rules files, skill guide and browser verification.

Basic lesson-file support belongs to step 4: without it, `pull` and `show` fail on any page with a chat.

## Complexity Tracking

No violations.
