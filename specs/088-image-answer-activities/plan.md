# Implementation Plan: Image answers for choice activities

**Branch**: `088-image-answer-activities` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/088-image-answer-activities/spec.md`

## Summary

A choice activity (`ACTIVITY` block, spec 074) may link existing `IMAGE` blocks of its page as answers, mixed with `BUTTON` blocks. The change is a widening of existing code paths, not a new feature surface: `ActivityContent.existingAnswers` and `PageBlockService.requireLinks` accept `IMAGE` as an answer type; the public check takes a neutral `answerId` (keeping `buttonId` as alias); `correctButtonId` keeps its name. Public tagging, admin link responses and delete cleanup already work type-agnostically and only need tests. On the front-end a new `LinkedImageAnswer` makes a linked image a keyboard-accessible answer with right/wrong rings, and the builder's answer picker/activity card learn to list images with thumbnails. See [research.md](research.md).

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5) back-end; TypeScript 5 strict, React 19 front-end

**Primary Dependencies**: Spring Web/Security, NamedParameterJdbcTemplate, Jackson; TanStack Start/Router, TailwindCSS 4, Shadcn UI, react-i18next, lucide-react

**Storage**: PostgreSQL 18 — no schema change, no migration (content JSONB only)

**Testing**: JUnit 5 unit tests (local) + Spring integration tests (CI Postgres); front-end has no unit-test runner → lint, build and browser verification

**Target Platform**: web (SSR front-end on :8080, REST API on :8081)

**Project Type**: web application (`back-end/` + `front-end/`)

**Performance Goals**: no new queries on public paths beyond today's (the page's blocks are already loaded once)

**Constraints**: the correct answer must never reach non-teachers; old open tabs posting `buttonId` must keep working; no new dependency

**Scale/Scope**: ≤ 4 answers per activity, ≤ 100 blocks per page

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Simplicity First | ✅ | No table, column, endpoint or dependency; one constant and widened checks; field rename avoided. |
| II. Component-Driven UI | ✅ | `LinkedImageAnswer` is a named component reusing `ImageBlockView`; picker changes stay in `ActivityAnswersPicker`. |
| III. Evolution-Ready Architecture | ✅ | The check call stays in `lib/pageBlocks.ts` (`checkActivityAnswer`); no fetching inside components. |
| Workflow: browser verification | ✅ planned | quickstart scenarios A–C run in the browser pane before completion. |
| Workflow: no dead code | ✅ | `buttonId` alias is live compatibility, documented; no commented-out code. |

Post-design re-check: unchanged — all gates pass. Complexity Tracking not needed.

## Project Structure

### Documentation (this feature)

```text
specs/088-image-answer-activities/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (files expected to change)

```text
back-end/src/main/java/com/kuky/backend/lessons/
├── dto/CheckAnswerRequest.java          # + answerId (buttonId kept as alias)
├── controller/LessonBlockCheckController.java  # pass both ids
└── service/
    ├── ActivityContent.java             # ANSWER_TYPES; existingAnswers accepts IMAGE; javadoc
    ├── PageBlockService.java            # requireLinks: ACTIVITY answers BUTTON|IMAGE; check resolves answerId/buttonId
    └── PublicPageAssembler.java         # verify only (tags via existingAnswers)

back-end/src/test/java/com/kuky/backend/lessons/
├── ActivityContentTest.java             # IMAGE / mixed / other types ignored
└── ActivityBlockIntegrationTest.java    # link, refuse, check, alias, cleanup, public secrecy

front-end/src/
├── lib/pageBlocks.ts                    # checkActivityAnswer sends {answerId}; comments
├── components/lessons/
│   ├── LinkedImageAnswer.tsx            # NEW: clickable/keyboard image answer with rings
│   ├── BlockRenderer.tsx                # route IMAGE+activityId(no role) → LinkedImageAnswer; feedback anchors and "Respuesta N" numbering include images
│   └── ActivityContext.tsx              # rename param buttonId → answerId (internal)
├── components/admin/lessons/
│   ├── ActivityAnswersPicker.tsx        # options for buttons and images (thumbnail + alt / "Imagen")
│   ├── ActivityDetailsEditor.tsx        # pass image options
│   └── PageContentEditor.tsx            # build options from images too; activity card lists images; image card badge
└── i18n/locales/es.ts (+ ro/en if they mirror these keys)  # "Respuesta {{n}}", "Imagen", updated picker texts
```

**Structure Decision**: existing web-application layout (`back-end/`, `front-end/`); all changes stay inside the `lessons` package and the lesson/builder components.

## Implementation outline

1. **Back-end content rule** — `ActivityContent.ANSWER_TYPES`, `existingAnswers` filter, javadoc saying `correctButtonId` names a button or image; unit tests.
2. **Back-end link validation** — in `requireLinks`, split the ACTIVITY answer type check from the DRAG_DROP_LINKED item check (items stay BUTTON-only); update messages ("Un botón ya es respuesta…" → "Un bloque ya forma parte de otra actividad." for answers too, "La respuesta correcta debe ser una de las respuestas de la actividad.").
3. **Back-end check** — `CheckAnswerRequest(UUID buttonId, UUID answerId, …)` (add the component, keep order-insensitive JSON); `check(...)` resolves the id (R1) before the existing membership/correct logic.
4. **Back-end tests** — integration cases from contracts/api.md; delete-cleanup for IMAGE and GROUP; public JSON secrecy.
5. **Front-end check call** — `checkActivityAnswer(activityId, answerId)` posts `{answerId}`.
6. **Front-end learner view** — `LinkedImageAnswer`; `BlockView` branch before the plain IMAGE branch (after matching/sort/classify branches, which require a role); `feedbackAnchors` includes images; per-activity answer numbering in reading order for the "Respuesta N" fallback (computed in `BlockRenderer` alongside anchors, provided via the same context or a sibling one).
7. **Front-end builder** — picker options with kind, thumbnail and alt; activity card listing; image card badge; try-it preview works through `BlockView`.
8. **Docs** — CLAUDE.md "Page activities" bullet: answers are BUTTON or IMAGE, `answerId` + `buttonId` alias, `correctButtonId` kept; `/lecciones` route row mentions picture answers.
9. **Verify** — lint, build, quickstart A–C in the browser.

## Complexity Tracking

Not needed — no constitution violations.
