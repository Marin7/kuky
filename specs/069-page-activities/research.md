# Research: Lesson Page Activities

## Decision 1 — Activity = container block of buttons
**Decision**: New top-level block type `ACTIVITY`, a container like `GROUP` (children via `parent_block_id`), whose children are `BUTTON` blocks (its answers). Content `{prompt, explanation, correctButtonId}`. Migration `V46`.
**Rationale**: The teacher asked for answers to be buttons created in the builder with the same count as the buttons; a container makes that true by construction, and reuses the existing child numbering, cascade delete, lock, limit and button editor. The earlier self-contained "choice question" (V45) stored option text inside the block; it is replaced.
**Alternatives**: activity referencing buttons elsewhere on the page by id (rejected: the count could drift, deleted or shared buttons need extra rules); a flag on button content (rejected: pollutes plain buttons).

## Decision 2 — Children rules
**Decision**: Only `BUTTON` children, at most 4 (`409 ACTIVITY_FULL`), one per row (order only), never nested (DB check `type NOT IN ('GROUP','ACTIVITY') OR parent_block_id IS NULL`), created via `parentId` on `POST …/blocks`. Layout validation (`PageLayout.validate`) knows the rule for activity entries of the `groups` map.
**Rationale**: Keeps one layout endpoint; the rules live in the one pure validator.

## Decision 3 — Correct answer stored in the activity
**Decision**: `correctButtonId` (UUID or null) in the activity's content. The service refuses an id that is not a child; deleting the correct child, or a layout that moves it out, resets it to null.
**Rationale**: The activity can be built step by step (create, add buttons, then mark), so "complete" is a visibility state rather than a save-time rule.

## Decision 4 — Visibility = playable
**Decision**: `ActivityContent.isPlayable` (≥ 2 answers and the correct one among them). `LessonPageService.getLessonView` leaves out any activity that is not playable; `check` answers 404 for one.
**Rationale**: Makes the "mandatory number of answers" real for students without blocking the teacher's work in progress.

## Decision 5 — Keep the answer out of public data
**Decision**: `PageBlock.publicContent()` returns `{prompt}` for an activity (and `viewContent()` for everything else); the public view uses it for top-level blocks and children; admin responses keep `viewContent()`. Children are plain button blocks (label/color/size), safe to publish.
**Rationale**: One choke point on the only public read path.

## Decision 6 — Check endpoint
**Decision**: `POST /api/v1/lesson-page-blocks/{activityId}/check` with `{buttonId}` → `{correct}` (+ `explanation` when correct and non-empty). Public (`permitAll`), read-only, 404 `LESSON_PAGE_BLOCK_NOT_FOUND` for unknown/non-activity/not-playable, 422 when `buttonId` is missing or not one of the activity's answers. CSRF is disabled app-wide.

## Decision 7 — Validation
**Decision**: Pure `ActivityContent.normalize` whitelist: prompt trimmed, control-free, 0–300 (optional, the question may be in text blocks above); explanation 0–300 (non-text → 422); `correctButtonId` UUID or null; unknown keys dropped. Limits mirrored in `lib/pageBlocks.ts` (`ACTIVITY_*`).

## Decision 8 — Front-end
**Decision**: `ActivityBlockView` (frame, prompt, answers as `ButtonBlockView` in `bare` mode with `onClick`/`state`) takes a `check(buttonId)`; public uses the server, the builder preview compares locally (`activityChecker` goes local when the content carries `correctButtonId`, i.e. admin content). Builder: `ActivityBlockCard` + `ActivityDetailsEditor`; activities are kept out of the generic `groups` arrangement (`Arrangement.noGroup`) and their answer order is saved through the same layout endpoint.

## Decision 9 — Explanation
**Decision**: Optional plain text ≤ 300, delivered only inside a correct check response. Explanations often contain the answer, so they follow the same spoiler rule as `correctButtonId`.

## Decision 10 — Migrating V45 rows
**Decision**: `V46` converts each `CHOICE_QUESTION` row into an `ACTIVITY` with one `BUTTON` child per option (label cut to 40, primary/medium) and `correctButtonId` set from `correctIndex`; a question that sat inside a group is moved to the page's end (activities are top level).
