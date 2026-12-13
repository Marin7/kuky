---

description: "Task list for 088 — image answers for choice activities"
---

# Tasks: Image answers for choice activities

**Input**: Design documents from `specs/088-image-answer-activities/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Requested by the feature description — back-end unit + integration tests are included. The front-end has no unit-test runner; its behaviour is verified in the browser (constitution) via quickstart.md.

**Organization**: Phases by user story (US1 student answers with a picture — P1; US2 teacher links images — P1; US3 cleanup on delete — P2).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 / US2 / US3

## Path Conventions

- Back-end: `back-end/src/main/java/com/kuky/backend/lessons/…`, tests in `back-end/src/test/java/com/kuky/backend/lessons/…`
- Front-end: `front-end/src/…`

---

## Phase 1: Setup

**Purpose**: nothing to install — no dependency, migration or config change.

- [X] T001 Confirm the branch is `088-image-answer-activities` and the back-end compiles before changes (`cd back-end && ./gradlew compileJava`) and the front-end builds (`cd front-end && npm run build`)

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: the content rule and link validation that both P1 stories rely on (students can't see image answers until the server accepts and tags them; the teacher can't save them until `requireLinks` accepts them).

- [X] T002 In `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityContent.java` add `public static final Set<String> ANSWER_TYPES = Set.of("BUTTON", "IMAGE")`; make `existingAnswers` keep ids whose block type is in `ANSWER_TYPES` (was BUTTON only); update the class/method javadoc so `answerIds` are "BUTTON or IMAGE blocks of the same page (spec 088)" and `correctButtonId` "names the correct linked answer, button or image — name kept, spec 088"; change the duplicate message to "Una respuesta no puede repetirse."
- [X] T003 [P] Extend `back-end/src/test/java/com/kuky/backend/lessons/ActivityContentTest.java`: `existingAnswers` keeps IMAGE and BUTTON answers in answer order, drops ids whose block is TEXT/TEXT_INPUT/FLIP_CARD/GROUP or missing; `isPlayable` true for 2 images + correct image, true for a mixed button/image pair, false when the correct image no longer exists
- [X] T004 In `back-end/src/main/java/com/kuky/backend/lessons/service/PageBlockService.java` `requireLinks`: split the shared `buttons` list so ACTIVITY answers are checked against `ActivityContent.ANSWER_TYPES` (message "Una respuesta debe ser un botón o una imagen de esta página.") while DRAG_DROP_LINKED items stay BUTTON-only (message unchanged); for ACTIVITY use "Un bloque ya forma parte de otra actividad." for the already-linked error and "La respuesta correcta debe ser una de las respuestas de la actividad." for the correct-not-among-answers error; update the method javadoc (spec 088)
- [X] T005 Verify (read, change only if needed) that `PublicPageAssembler.java` tags every id from `ActivityContent.existingAnswers` with `activityId` regardless of block type, and that `BlockLinks.linkMap` / `PageBlockService.adminOf`/`toAdmin` already emit `activityId` (role `ANSWER`, no `activityRole` field) for linked IMAGE blocks, top level and group children; fix any BUTTON-only filter found (files in `back-end/src/main/java/com/kuky/backend/lessons/service/`)

**Checkpoint**: an ACTIVITY can be saved with image answers via the API and the public lesson tags them.

---

## Phase 3: User Story 1 — Student answers by clicking a picture (P1) 🎯 MVP

**Goal**: a linked image on a published page is a keyboard-accessible answer, checked by the server with right/wrong ring, feedback, lock and Continuar gating.

**Independent Test**: quickstart.md scenario B (activity set up through the API or US2), plus the `ActivityBlockIntegrationTest` check cases.

### Tests (US1)

- [X] T006 [US1] In `back-end/src/test/java/com/kuky/backend/lessons/ActivityBlockIntegrationTest.java` add check cases (published page, activity with 2 images + 1 button, correct = an image): `{answerId: correctImage}` → `{correct:true, explanation}`; `{answerId: wrongImage}` → `{correct:false}` without explanation; `{buttonId: correctImage}` still works (alias); `{answerId:a, buttonId:b}` with a≠b → 422; `{answerId:a, buttonId:a}` → 200; `{}` → 422; an image of the page not in the activity → 422; draft-only image link (not yet published) → 404 / not tagged
- [X] T007 [US1] In the same test file add a public-view case: `GET /api/v1/lessons/{id}` tags both linked images (top level and inside a group) with `activityId` and no `activityRole`; an unlinked image has no `activityId`; the ACTIVITY content is exactly `{prompt}` and the JSON contains no `correctButtonId`, `answerIds` or `explanation`

### Implementation (US1)

- [X] T008 [US1] In `back-end/src/main/java/com/kuky/backend/lessons/dto/CheckAnswerRequest.java` add a `UUID answerId` component (keep `buttonId`); update the javadoc: `answerId` (or its alias `buttonId`) answers an ACTIVITY with a linked button or image
- [X] T009 [US1] In `back-end/src/main/java/com/kuky/backend/lessons/controller/LessonBlockCheckController.java` and `PageBlockService.check(...)` pass both ids; in the ACTIVITY branch resolve the chosen id: neither → 422 "Elige una de las respuestas."; both and different → 422 "Elige una sola respuesta."; else the non-null one — then the existing membership/correct logic unchanged; rename the local/param to `answerId` and update the method javadoc
- [X] T010 [P] [US1] In `front-end/src/lib/pageBlocks.ts` make `checkActivityAnswer(activityId, answerId)` post `{ answerId }`; rename `buttonId` params to `answerId` in `activityChecker` and its comments (mention spec 088: answers are buttons or images; `correctButtonId` name kept)
- [X] T011 [P] [US1] In `front-end/src/components/lessons/ActivityContext.tsx` rename the `buttonId` parameters/fields to `answerId` (internal only; no behaviour change)
- [X] T012 [P] [US1] Add i18n keys in `front-end/src/i18n/locales/es.ts`, `ro.ts`, `en.ts`: `lessonView.activityImageAnswer` = "Respuesta {{n}}" / "Răspunsul {{n}}" / "Answer {{n}}"
- [X] T013 [US1] In `front-end/src/components/lessons/ImageBlockView.tsx` add optional props `decorativeImg?: boolean` (the `<img>` gets `alt=""` so a wrapper's `aria-label` is the only name) and `fallbackLabel?: string` (when the file fails to load, show a bordered `min-h-16` placeholder with the alt, else `fallbackLabel`, instead of collapsing); default behaviour unchanged
- [X] T014 [US1] Create `front-end/src/components/lessons/LinkedImageAnswer.tsx`: props `{activityId, block (IMAGE), position, isAnchor}`; uses `useActivity(activityId)`; without a provider returns plain `<ImageBlockView content=…/>`; otherwise a `div role="button"` with `tabIndex` 0 (−1 and `aria-disabled` when `activity.locked`), `aria-label` = alt or `t("lessonView.activityImageAnswer",{n: position})`, Enter/Space (preventDefault) and click call only `activity.choose(block.id)`; wraps `ImageBlockView` with `decorativeImg` and `fallbackLabel={t("lessonView.activityImageAnswer",{n: position})}` (spec FR-016: a broken picture stays a visible, clickable placeholder); rounded hover/focus ring (`hover:ring-2 hover:ring-primary/40 focus-visible:ring-2 focus-visible:ring-primary`, `cursor-pointer`), and after a check on this id the same green/red ring + `Check`/`X` icon colours `ButtonBlockView` uses for `state`; renders `<ActivityFeedback activityId=…/>` underneath when `isAnchor`
- [X] T015 [US1] In `front-end/src/components/lessons/BlockRenderer.tsx`: (a) `feedbackAnchors` treats `(b.type === "BUTTON" || b.type === "IMAGE") && b.activityId && !b.activityRole` as an answer; (b) compute per-activity answer positions in reading order (top level then group children, same visit) into a sibling context/map; (c) in `BlockView`, after the classify/sort/matching branches and before `if (block.type === "IMAGE") return <ImageBlockView …/>`, route `block.type === "IMAGE" && block.activityId && !block.activityRole` to `LinkedImageAnswer` with its position and anchor flag; export `ActivityFeedback` for reuse if it is file-local
- [X] T016 [US1] Check `front-end/src/lib/pageProgress.ts` / `PageCompletionContext` need no change (Continuar keys on the ACTIVITY id, reported by `ActivityBlockView` on a right answer) and that the slide stage renders `LinkedImageAnswer` through the same `BlockView` (no change expected); note findings in the PR description

**Checkpoint**: US1 works end to end on a page whose activity was linked through the API (`PUT /admin/lesson-page-blocks/{id}`).

---

## Phase 4: User Story 2 — Teacher links images in the builder (P1)

**Goal**: the answer picker, activity card, badge and try-it preview handle image answers.

**Independent Test**: quickstart.md scenario A.

### Tests (US2)

- [X] T017 [US2] In `back-end/src/test/java/com/kuky/backend/lessons/ActivityBlockIntegrationTest.java` add link-validation cases via `PUT /api/v1/admin/lesson-page-blocks/{id}`: 4 images → 200; 2 buttons + 2 images, correct = image → 200; an image inside a group → 200; a TEXT, TEXT_INPUT or FLIP_CARD id → 422; an image of another page → 422; an image already linked to a MATCHING (or SORT) activity → 422; an image already an answer of another ACTIVITY → 422; 5 answers → 409 `ACTIVITY_FULL`; the admin block list shows `activityId` on the linked image (top level and group child)

### Implementation (US2)

- [X] T018 [US2] In `front-end/src/components/admin/lessons/ActivityAnswersPicker.tsx` replace `PageButtonOption` with `ActivityAnswerOption = {id, activityId?} & ({kind:"BUTTON", label} | {kind:"IMAGE", imageId, version, alt})`; rename prop `buttons` → `options`; render each option (linked list and add list) with a `h-8 w-8 object-cover rounded` thumbnail from `lessonImageUrl(imageId, version)` plus the alt (or `t("pageBlocks.activityImageAnswerUntitled")` = "Imagen") for images, the label for buttons; keep link/unlink/up/down/correct radio and the `ACTIVITY_MAX_ANSWERS` limit; update the component doc comment (spec 088)
- [X] T019 [US2] In `front-end/src/components/admin/lessons/PageContentEditor.tsx` build `pageAnswerOptions` from BUTTON **and** IMAGE blocks (top level and group children) instead of `pageButtons`, pass them to `ActivityDetailsEditor` and to the activity card; keep any other consumer of `pageButtons` working (rename only where it is the activity pool)
- [X] T020 [US2] In `front-end/src/components/admin/lessons/ActivityDetailsEditor.tsx` accept/pass `options: ActivityAnswerOption[]` to the picker
- [X] T021 [US2] In `front-end/src/components/admin/lessons/ActivityBlockCard.tsx` list linked answers with the same option rendering (thumbnail + alt for images); update "what is missing" texts that say "botones" to "respuestas" where they refer to answers
- [X] T022 [US2] Verify the linked-block badge in `PageContentEditor.tsx` (~line 900) shows `pageBlocks.activityLinkedBadge` + activity name on IMAGE block cards with `activityId` and no role (top level and inside groups); add the IMAGE case if the badge is rendered only for buttons
- [X] T023 [US2] Verify the try-it preview (`PageContentEditor.tsx` ~line 1264–1316, `ActivityProvider` with local `activityChecker`) renders linked images via `BlockView` → `LinkedImageAnswer` and checks locally; adjust if it renders answers from labels only
- [X] T024 [P] [US2] Update i18n texts in `front-end/src/i18n/locales/es.ts`, `ro.ts`, `en.ts`: add `pageBlocks.activityImageAnswerUntitled` ("Imagen"/"Imagine"/"Image"); reword picker/card strings that say "botones" for answers to "botones o imágenes" / "respuestas" (keep `activityLinkedBadge` unchanged)

**Checkpoint**: the teacher can build, preview and publish a picture question without the API.

---

## Phase 5: User Story 3 — Links stay consistent on delete (P2)

**Goal**: deleting a linked image or its group cleans the activity; deleting the activity leaves images; library delete still guarded.

**Independent Test**: quickstart.md scenario C.

- [X] T025 [US3] In `back-end/src/test/java/com/kuky/backend/lessons/ActivityBlockIntegrationTest.java` add: delete the correct linked IMAGE → `answerIds` without it and `correctButtonId` null, activity no longer in the public lesson after publish; delete a GROUP holding a linked image → removed from `answerIds`; delete the ACTIVITY → its images still exist with no `activityId`; `DELETE /admin/lesson-images/{id}` of a picture used by a linked image block → 409 `LESSON_IMAGE_IN_USE`
- [X] T026 [US3] Verify `PageBlockService.unlink` and the delete/group-delete paths in `back-end/src/main/java/com/kuky/backend/lessons/service/PageBlockService.java` pass IMAGE ids (they are type-agnostic); update the `unlink` javadoc to mention ACTIVITY answers may be images; fix only if T025 fails

**Checkpoint**: all three stories pass independently.

---

## Phase 6: Polish & cross-cutting

- [X] T027 [P] Update `CLAUDE.md` "Page activities" bullet: answers are linked BUTTON **or IMAGE** blocks (spec 088), check body `{answerId}` with `buttonId` still accepted (contract: `specs/088-image-answer-activities/contracts/api.md`), `correctButtonId` name kept for any answer kind, `LinkedImageAnswer` on the page; mention picture answers in the `/lecciones/{id}` and `/panel` rows of the "Current pages" table
- [X] T028 Run `cd back-end && ./gradlew test` (unit tests locally) and `cd front-end && npm run lint && npm run build`; fix failures
- [X] T029 Run quickstart.md scenarios A, B, C in the browser pane (desktop + mobile width + a slide page), including keyboard-only answering and the accessibility-tree names; capture a screenshot of a checked image answer

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 (T002 before T004; T003 after T002) → US1 and US2 can then proceed in parallel → US3 → Polish.
- US1 needs only Phase 2 (activities can be linked through the API for testing). US2's preview (T023) benefits from US1's `LinkedImageAnswer` (T013/T015) but its picker/card/badge tasks do not depend on US1.
- US3 is test-first: T025 then T026 (code change only if a test fails).
- Within US1: T008 → T009; T013 → T014 → T015; T010/T011/T012 independent.

## Parallel Examples

- **After Phase 2**: back-end tests T006 → T007 → T017 → T025 (one file, so in sequence) alongside front-end T010 ‖ T011 ‖ T012 ‖ T024.
- **US1 front-end**: T010 ‖ T011 ‖ T012, then T013 → T014 → T015.
- **US2 front-end**: T018 → (T019 ‖ T021), then T020, T022, T023.

## Implementation Strategy

1. **MVP** = Phase 2 + US1: image answers playable by students (teacher links via the API or temporarily via existing tooling).
2. Add US2 so Paula can build them in the builder → feature usable end to end.
3. Add US3 tests/cleanup confirmation → robust.
4. Polish: docs, lint/build, browser verification.

## Notes

- No migration, no new endpoint, no new dependency.
- Integration tests run in CI (local `./gradlew test` skips them); unit tests (`ActivityContentTest`) run locally.
- Never expose `correctButtonId`/`answerIds`/`explanation` on public paths — `PageBlock.publicContent()` stays the only accessor there.
