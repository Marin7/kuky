# Implementation Plan: "¿Ser o estar?" game (second kind of the two-box sorting game)

**Branch**: `094-ser-estar-game` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/094-ser-estar-game/spec.md`

## Summary

"¿El o la?" (spec 093, committed on `release/v2`, not yet on `main`) becomes the first **kind** of a generic **two-box sorting game**, named **choice sort** in code. "¿Ser o estar?" is the second kind. A kind is one Java enum constant and one front-end config entry. Each kind defines:
- its two **choices** (`EL`/`LA`, `SER`/`ESTAR`);
- its **item format** (`WORD`: a noun of 1–30 characters; `GAP_SENTENCE`: a sentence of up to 120 characters with exactly one `___`);
- its box labels, keys, paste prefixes and how an item is shown with its answer.

Everything else is shared and unchanged from spec 093:
- per-item judging with the version check, the final reveal and nothing stored;
- the shuffle, the countdown, the ~2 s mistake pause and Repasar fallos;
- ordering under an advisory lock, the paste box and Probar.

How the change is made:
- **Storage**: one migration, `V70__choice_sort_kinds.sql`. It renames `gender_sort_sets` to `choice_sort_sets` and adds `kind` (existing rows become `GENDER`). It renames `words` to `items` and rewrites each item from `{word, article}` to `{text, choice}`. Order is kept **per kind** (R2). V69 is not edited, because it is already pushed (R1).
- **API**: the kind is a path segment (`/api/v1/games/choice-sort/{kind}/sets…`, `/api/v1/admin/games/choice-sort/{kind}/sets…`, with `kind` ∈ `gender`, `ser-estar`). Each set is loaded by **id and kind**. A set of another kind, or an unknown kind, is therefore a 404 (FR-013). A set is created under its kind's path and no request carries a kind, so a set's kind can never change (FR-001) (R3).
- **Renaming** (spec 093 is unreleased, FR-005): `article` → `choice`, `word(s)` → `item(s)`/`text`, `GenderSort*` → `ChoiceSort*`, `GENDER_SORT_SET_*` → `CHOICE_SORT_SET_*` (R4).
- **Rules**: `GenderSortRules` becomes `ChoiceSortRules`, parameterized by `SortKind`. The new gap-sentence normalizer lives in `GameText`/`ChoiceSortRules` and is mirrored in `lib/choiceSort.ts` for the teacher form (R5).
- **Front end**:
  - one kind config (`SORT_KINDS`) drives the labels, keys, colours, paste parsing and how an item is shown;
  - `ItemText` draws the gap as an accessible blank and shows the completed item with the infinitive highlighted (Clarification 1);
  - the cards widen and wrap for sentences (R7);
  - the two route pairs (`/juegos/el-o-la…`, `/juegos/ser-o-estar…`) are thin wrappers around shared page components;
  - the panel's Juegos tab shows one `ChoiceSortAdmin kind=…` section per kind (R8).
- **Dev seed**: the gender block moves to the new table and shape, and a ser/estar sample set is added (R10).

## Technical Context

**Language/Version**: Java 21 (back end); TypeScript 5 strict, React 19 (front end)

**Primary Dependencies**: Spring Boot 3.5 (web, security, JDBC via `NamedParameterJdbcTemplate`), Flyway 11; TanStack Start/Router, TailwindCSS 4, Shadcn UI, lucide-react, react-i18next, `@dnd-kit/core`. **No new dependencies.**

**Storage**: PostgreSQL 18. No new table: `V70__choice_sort_kinds.sql` renames and extends `gender_sort_sets` → `choice_sort_sets` (adds `kind`, renames `words` → `items`, rewrites the item JSON keys, and changes the order index to `(kind, display_order)`). Rounds are never stored.

**Testing**:
- JUnit 5 pure `ChoiceSortRulesTest` (renamed from `GenderSortRulesTest`). Every spec-093 case is kept on `GENDER`. New `SER_ESTAR` cases: gap normalization (runs of 3+ `_` → `___`; 0 or 2 gaps refused; a stray `_` refused), 120-character limit, a letter required outside the gap, capitalization and punctuation kept, duplicate key (case/accents/spaces), a choice of the wrong kind refused, judging.
- `GameTextTest` gains the gap-sentence helper cases. `GuessWordRulesTest` and `LetterWheelRulesTest` stay green.
- Integration (CI Postgres), `ChoiceSortIntegrationTest` (renamed). Every spec-093 assertion is kept on `/gender/`. Also:
  - kind isolation: the other kind's id → 404 for player and teacher, and an unknown kind → 404;
  - independent order per kind (move/delete in one kind never shifts the other);
  - `{"choice":"EL"}` on a ser/estar set → 422;
  - no `choice`/`note` in list/start responses for either kind.
- Front end: lint, build, browser verification (constitution).

**Target Platform**: Existing Linux server and the SSR front end; phones (touch) and desktops.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**: As in spec 093: feedback in under 0.5 s (one small request, a map lookup) and the end of the round within 1 s of the countdown reaching 0.

**Constraints**:
- No choice before the item is sorted or the round ends (FR-007, SC-005).
- Signed-in only: `/api/v1/games/**` is already `authenticated()`, so `SecurityConfig` doesn't change.
- `robots.txt` already has `Disallow: /juegos`, which covers `/juegos/ser-o-estar`. The routes add `noindex`.
- A 120-character sentence, both boxes, the timer and the counts fit on a 375 px phone without scrolling (SC-004).
- "¿El o la?" must not change behaviour (SC-006).

**Scale/Scope**: One teacher, tens of sets per kind of up to 60 items, a handful of players at once.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table, no new endpoint shape, no new dependency. One kind enum and one front-end config, instead of a copy of the whole game (R3, R6). The renames are mechanical (`git mv`) and happen before the first release, so no compatibility layer is needed. |
| II. Component-Driven UI | Pass. Shared named components (renamed): `ChoiceSortList`, `ChoiceSortStart`, `ChoiceSortBoard`, `FlyingItem`, `ChoiceDropBox`, `ChoiceSortStatus`, `MistakeReveal`, `ChoiceSortResult`, plus the new `ItemText`; admin `ChoiceSortAdmin` / `ChoiceSortForm` / `ChoiceSortItemRow` / `ChoiceSortPasteBox`. All built from Shadcn primitives. |
| III. Evolution-Ready Architecture | Pass. This change exists for it: a later por/para kind is one `SortKind` constant (reusing `GAP_SENTENCE`), one `SORT_KINDS` entry, one widened `CHECK` value, i18n strings, two thin route files and a catalog card (SC-008, verified in research R6). API calls stay in `lib/choiceSort.ts` and round state in `useChoiceSortRound`. |
| Workflow: browser verification | Planned in quickstart.md: ser/estar end to end (drag, tap, ←/S/→/E, mistake reveal with the infinitive, result list, Repasar fallos), a 120-character sentence at 375 px, the "¿El o la?" regression pass, kind isolation by URL, and teacher paste/validation/order per kind. |

**Post-design re-check**: Pass. The design extends one package and one set of front-end folders. The migration is additive and safe for existing data (R1). No complexity tracking is needed.

## Project Structure

### Documentation (this feature)

```text
specs/094-ser-estar-game/
├── plan.md              # This file
├── research.md          # Phase 0 decisions (R1–R11)
├── data-model.md        # Table after V70, item JSON, kinds, validation, state
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # Player and teacher endpoints per kind, error codes
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

`→` = renamed with `git mv` (history kept), then edited. `+` = new.

```text
back-end/src/main/resources/db/migration/V70__choice_sort_kinds.sql   + rename table/column, add kind, rewrite item JSON, (kind, display_order) index
back-end/src/main/resources/db/dev/games_seed.sql                     gender block → new table/shape; + ser/estar sample set

back-end/src/main/java/com/kuky/backend/games/
├── model/GameKind.java                         GENDER_SORT("gender-sort") → CHOICE_SORT("choice-sort")
├── model/SortKind.java                         + GENDER("gender", EL/LA, WORD), SER_ESTAR("ser-estar", SER/ESTAR, GAP_SENTENCE); fromSlug()
├── model/ItemFormat.java                       + WORD (1–30, lower case), GAP_SENTENCE (≤120, one "___")
├── model/Article.java                          deleted (choices are kind-validated strings)
├── model/ChoiceSortSet.java                    → from GenderSortSet: + kind; words → items; item(id)
├── model/ChoiceSortItem.java                   → from GenderSortWord: (id, text, choice, hint, note)
├── service/ChoiceSortRules.java                → from GenderSortRules: normalizeItems(kind, rows), duplicateKey, judge(set, itemId, choice)
├── service/GameText.java                       + normalizeGapSentence(raw, max) (shared, pure)
├── service/ChoiceSortService.java              → player: list(kind), start(kind,id), sort, reveal
├── service/ChoiceSortAdminService.java         → list/get/create/update/move/delete per kind, per-kind lock
├── repository/ChoiceSortSetRepository.java     → JDBC; WHERE kind = :kind everywhere; lockOrder(kind)
├── controller/ChoiceSortController.java        → /api/v1/games/choice-sort/{kind}/sets/**
├── controller/ChoiceSortAdminController.java   → /api/v1/admin/games/choice-sort/{kind}/sets/**
├── dto/ChoiceSortListItem.java                 → {id, number, topic, itemCount}
├── dto/ChoiceSortStartResponse.java            → {id, kind, number, total, topic, items:[ChoiceSortCardDto], version}
├── dto/ChoiceSortCardDto.java                  → from GenderSortWordCardDto: {id, text, hint}
├── dto/SortRequest.java / SortResponse.java    {version, itemId, choice} → {correct, choice, note}
├── dto/RevealRequest.java / RevealResponse.java / RevealedItemDto.java   {version} → {items:[{id, choice, note}]}
├── dto/ChoiceSortItemDto.java                  → {id?, text, choice, hint, note}
├── dto/ChoiceSortAdminResponse.java            → {id, kind, position, topic, itemCount, items, updatedAt}
├── dto/SaveChoiceSortSetRequest.java           → {topic, items}
├── dto/MoveChoiceSortSetRequest.java           → {position}
├── exception/ChoiceSortSetNotFoundException.java   → 404 CHOICE_SORT_SET_NOT_FOUND (also unknown kind)
└── exception/ChoiceSortSetChangedException.java    → 409 CHOICE_SORT_SET_CHANGED

back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java   renamed codes

back-end/src/test/java/com/kuky/backend/games/
├── ChoiceSortRulesTest.java                    → + SER_ESTAR cases
├── GameTextTest.java                           + gap-sentence cases
└── ChoiceSortIntegrationTest.java              → + kind isolation, per-kind order, wrong-kind choice

front-end/src/
├── assets/games/ser-estar.svg                  + icon in the same style
├── lib/games.ts                                + catalog entry "ser-o-estar" (kind "SER_ESTAR"); GENDER_SORT → GENDER
├── lib/choiceSort.ts                           → from genderSort.ts: SORT_KINDS config, API per kind, limits per format,
│                                                 normalizeGapSentence/validateRows/duplicateKey mirror, parsePasted(kind, text),
│                                                 completeItem(kind, text, choice), shuffle (unchanged)
├── lib/useChoiceSortRound.ts                   → kind-aware (choices, labels for announcements)
├── routes/juegos_.el-o-la.tsx, juegos_.el-o-la_.$setId.tsx          thin: <ChoiceSortListPage kind="GENDER"/> / <ChoiceSortGamePage …/>
├── routes/juegos_.ser-o-estar.tsx, juegos_.ser-o-estar_.$setId.tsx  + thin, kind="SER_ESTAR", noindex
├── components/games/
│   ├── ChoiceSortListPage.tsx, ChoiceSortGamePage.tsx   + page bodies moved out of the el-o-la routes
│   ├── ChoiceSortList.tsx, ChoiceSortStart.tsx, ChoiceSortStatus.tsx   → renamed, kind-aware texts
│   ├── ChoiceSortBoard.tsx                     → keys from SORT_KINDS[kind].keys
│   ├── FlyingItem.tsx                          → from FlyingWord: WORD = big type; GAP_SENTENCE = wider card, smaller type, wraps
│   ├── ChoiceDropBox.tsx                       → from ArticleDropBox: label/colour/key hint from the kind
│   ├── ItemText.tsx                            + gap as blank (sr "hueco") or completed with the highlighted choice
│   ├── MistakeReveal.tsx                       uses ItemText (completed)
│   └── ChoiceSortResult.tsx                    → uses ItemText (completed), wraps
├── components/admin/games/
│   ├── GamesTab.tsx                            <ChoiceSortAdmin kind="GENDER"/> + <ChoiceSortAdmin kind="SER_ESTAR"/>
│   ├── ChoiceSortAdmin.tsx, ChoiceSortForm.tsx → kind prop; title, Probar link, texts per kind
│   ├── ChoiceSortItemRow.tsx                   → from GenderSortWordRow: Input for words, wider Input for sentences; choice radio from kind
│   └── ChoiceSortPasteBox.tsx                  → paste help/parse per kind
├── routes/robots[.]txt.ts                      unchanged ("Disallow: /juegos" already covers it)
└── i18n/locales/es.ts, ro.ts                   games.choiceSort.* (shared), games.genderSort.* / games.serEstar.* (per kind);
                                                admin.games.choiceSort.* (shared), admin.games.genderSort.* / admin.games.serEstar.*

CLAUDE.md                                       Games bullet, error codes, pages table: spec 093 text updated to the kinds model
```

**Structure Decision**: Web application (existing `back-end/` + `front-end/`). The spec-093 code is renamed in place to the kind-neutral "choice sort" and extended. No new top-level package and no second copy of the game.

## Phase 0: Research

See [research.md](research.md). No NEEDS CLARIFICATION items remain: the spec's two clarifications settled the verb shown in the gap and the length of the mistake pause. Key decisions:
- **R1**: a new V70 migration; V69 is not edited.
- **R2**: order and lock per kind.
- **R3**: the kind in the path.
- **R4**: the rename map.
- **R5**: the gap-sentence rules and duplicate key.
- **R6**: the extension recipe for a later kind.
- **R7**: card sizing and wrapping.
- **R8**: shared page components and routes.
- **R9**: the ser/estar paste syntax.
- **R10**: the dev seed.
- **R11**: the documentation updates.

## Phase 1: Design & Contracts

- [data-model.md](data-model.md): the `choice_sort_sets` table after V70, the item JSON, `SortKind`/`ItemFormat`, the validation per format and the (unchanged) round state.
- [contracts/api.md](contracts/api.md): the player and teacher endpoints for any kind, with the request/response changes from spec 093 and the error codes.
- [quickstart.md](quickstart.md): migrate, seed and run; browser checks for every user story, including the "¿El o la?" regression pass.

## Complexity Tracking

No constitution violations to justify.
