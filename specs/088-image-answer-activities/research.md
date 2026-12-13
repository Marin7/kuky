# Research: Image answers for choice activities

All decisions below were taken from reading the current code (spec 074 activity, specs 077/086/087 item links). No open questions remain.

## R1 — Check request field

- **Decision**: `CheckAnswerRequest` gains `UUID answerId`; `buttonId` stays as an accepted alias. The service resolves the chosen id as: both null → 422 "Elige una de las respuestas."; both set and different → 422; otherwise the non-null one. The front-end (`checkActivityAnswer`) sends `{answerId}` from now on.
- **Rationale**: a neutral name matches what the id now is; keeping `buttonId` means a lesson tab opened before the deploy keeps working, and no other caller breaks. The record already has no bean validation (a bad answer must be 422, not 400), so the alias check lives in the service next to the existing membership check.
- **Alternatives**: keep only `buttonId` (misleading name forever); rename only (breaks open tabs during the deploy window).

## R2 — `correctButtonId` stays

- **Decision**: no rename in stored JSONB, admin responses or front-end types. Javadoc/comments say it names the correct answer (button or image).
- **Rationale**: no data migration, no V-file, no admin API change; the front-end preview's `activityChecker` keys on `"correctButtonId" in content` and keeps working.
- **Alternatives**: rename to `correctAnswerId` with a migration and dual-read — cost with no user-visible gain.

## R3 — Answer types

- **Decision**: a constant `ActivityContent.ANSWER_TYPES = {BUTTON, IMAGE}`. `existingAnswers` filters by it (today only BUTTON). In `PageBlockService.requireLinks`, ACTIVITY answers are type-checked against `ANSWER_TYPES` (message "Una respuesta debe ser un botón o una imagen de esta página."); DRAG_DROP_LINKED items stay BUTTON-only, so the shared `buttons` loop is split by type. The other-activity check (`linkedIdsOf`) and the correct-among-answers check are unchanged.
- **Rationale**: smallest change; `linkedIdsOf` already covers IMAGE ids used by matching/sort/classify, so the "one activity per block" rule holds across kinds automatically.

## R4 — Cleanup on delete

- **Decision**: no code change expected. `unlink(pageId, removed)` already strips any removed id from `answerIds` and nulls `correctButtonId`; the delete paths collect the deleted block (and a group's children) regardless of type. Verify with an integration test deleting an IMAGE and a GROUP holding one.
- **Note**: deleting a library image is already refused while any block references it (`LessonImageRepository` counts IMAGE blocks), so FR-023 needs only a regression test, if any.

## R5 — Public tagging and secrecy

- **Decision**: `PublicPageAssembler` already tags every id from `existingAnswers` with `activityId` (no role). Widening `existingAnswers` makes IMAGE answers tagged too. `publicContent()` of an ACTIVITY stays `{prompt}` — nothing new is exposed.
- **Admin**: `adminOf`/`toAdmin` already load links for IMAGE blocks (added for matching) and emit `activityId` for any linked block; `BlockLinks` role `ANSWER` already applies to every `answerIds` entry. No change beyond verifying.

## R6 — Front-end: linked image view

- **Decision**: new `LinkedImageAnswer` (next to `LinkedButton` in `BlockRenderer.tsx`, or its own file `components/lessons/LinkedImageAnswer.tsx`) used when `block.type === "IMAGE" && block.activityId && !block.activityRole`, placed before the plain `ImageBlockView` branch. It is a `div role="button" tabIndex=0` (a `<figure>` may not sit inside a `<button>`) wrapping `ImageBlockView`, with Enter/Space handling (same pattern as `MatchingItem`), `aria-pressed`-free, `aria-disabled` when locked, hover/focus ring (`ring-2 ring-primary/50`, `focus-visible:ring-primary`), and the right/wrong ring + icon matching `ButtonBlockView`'s `state` colours. Inert (plain `ImageBlockView`) when `useActivity` returns nothing (no provider).
- **Accessible name**: `aria-label` = the alt text, or `t("lessonView.activityImageAnswer", {n})` = "Respuesta N" when the alt is empty; the inner `<img>` then gets `alt=""` to avoid double announcement. N = position of the image among the activity's answers **in page reading order** (top level then group children), computed once per page like `feedbackAnchors` — the public payload does not carry the teacher's answer order and must not grow for this. (Spec FR-014 updated accordingly.)
- **Feedback anchor**: `feedbackAnchors` counts IMAGE answers too (`(b.type === "BUTTON" || b.type === "IMAGE") && b.activityId && !b.activityRole`), so the feedback sits under the last answer of either kind.
- **No zoom**: the wrapper's click calls only `activity.choose(block.id)`.
- **Slides**: `ImageBlockView` already uses `useSlideScale`; the wrapper adds no size rules.

## R7 — Builder

- **Decision**: `ActivityAnswersPicker`'s option type grows a `kind: "BUTTON" | "IMAGE"` plus, for images, `imageId`/`version`/`alt`; options are rendered with a 32 px thumbnail (`lessonImageUrl`) and the alt (or "Imagen") for images, the label for buttons. `ActivityDetailsEditor`/`PageContentEditor` build the option list from page buttons **and** images (top level and group children). The activity card (`ActivityBlockCard` area in `PageContentEditor`) lists image answers the same way; the try-it preview renders answers via the same `BlockView`, so a linked image becomes `LinkedImageAnswer` inside its `ActivityProvider` with the local checker.
- **Badge**: the image block card shows `pageBlocks.activityLinkedBadge` when its admin block has `activityId` and no role, mirroring the button card.

## R8 — Testing

- **Back-end**: extend `ActivityContentTest` (`existingAnswers`/`isPlayable` with IMAGE and mixed; other types ignored) and `ActivityBlockIntegrationTest` (link IMAGE → 200; link TEXT/TEXT_INPUT → 422; IMAGE linked to a matching activity → 422; check with `answerId` image → correct/explanation; `buttonId` still works; both differ → 422; neither → 422; delete linked image/group → unlinked and correct cleared; public JSON tags the image with `activityId`, no `correctButtonId`/`answerIds`/`explanation`). Integration tests run in CI only (local `./gradlew test` skips them); unit tests run locally.
- **Front-end**: the project has no unit-test runner; front-end behaviour (click, Enter/Space, rings, inert when unlinked, badge, picker thumbnails) is verified in the browser per the constitution, scripted in `quickstart.md`. `npm run lint` and `npm run build` must pass.
