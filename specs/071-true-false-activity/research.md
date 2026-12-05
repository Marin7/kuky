# Research: True/False Activity

## Decision 1: new block type `TRUE_FALSE`, not a configuration of ACTIVITY
**Rationale**: ACTIVITY is a container of BUTTON children with 2–4 teacher-written answers. A true/false is a fixed two-option choice with a boolean answer; modelling it as a childless block (like FILL_ANSWER) needs no child rows, no layout `groups` entry and no "correct button" bookkeeping.
**Alternatives**: a preset ACTIVITY with two "Verdadero/Falso" buttons — rejected: labels would be teacher-typed text (can't follow the visitor's language, FR-014) and the teacher could break it by editing/adding answers.

## Decision 2: content `{prompt, correct, explanation}`, field named `prompt`
**Rationale**: `PageBlock.publicContent()` already keeps only `prompt` for ACTIVITY/FILL_ANSWER; reusing the name means `TRUE_FALSE` only joins that condition and the secret-stripping choke point stays one place. `correct` is a nullable boolean: `null` = draft (not playable), mirroring FILL_ANSWER's "no answers yet" and ACTIVITY's "no correct button".

## Decision 3: reuse the public `check` endpoint with a new `choice` field
**Rationale**: `CheckAnswerRequest(buttonId, answer)` already dispatches by block type; adding `Boolean choice` keeps one public endpoint and one `permitAll` rule. Missing `choice` for a TRUE_FALSE → 422 (bad request body for that type), unknown/non-playable → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`, same as the other activities.

## Decision 4: no reveal endpoint
**Rationale**: with two options "show answer after N tries" adds nothing; unlimited retries already lead to the answer. Keeps scope minimal.

## Decision 5: visitor-facing labels reuse existing i18n
**Rationale**: FR-014 requires the same wording as homework true/false. The strings exist in es/en/ro (`admin.homework.questions.trueLabel/falseLabel` in all three; `es.ts`/`ro.ts` also have a `true:` key near line 476). The plan task is to pick (or add under `pageBlocks.*` by copying the values) keys the public page can use without depending on admin namespaces; right/wrong messages reuse the strings the other activities already use.

## Decision 6: migration `V48`
**Rationale**: next free number after V47; only widens `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check`. No data conversion, no new column (`image_id` check already forbids images here).

All Technical Context items are resolved; no NEEDS CLARIFICATION remain.
