# Implementation Plan: Gender-sort game ("¿El o la?")

**Branch**: `093-gender-sort-game` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/093-gender-sort-game/spec.md`

## Summary

A third game, **"¿El o la?"**, joins the Juegos area (specs 091, 092). A teacher-made **word set** holds 10–60 nouns, each with its article (`EL`/`LA`), an optional hint and an optional note.

How a round plays:
- The player picks 1, 2 or 3 minutes. The words of the set fly in one at a time, in a new random order, without their article.
- The player sorts each word into **el** or **la** by dragging it, tapping a box or using the keyboard.
- A right sort brings the next word at once. A wrong sort shows the right article and note for about 2 s.
- The round ends when every word is sorted or the countdown runs out. The result lists every word with its article, mistakes first.
- **Repasar fallos** replays only the wrong and not-sorted words.

How it is built, reusing specs 091/092:
- **Rules in code**: one pure class, `GenderSortRules`, normalizes and validates sets and judges a sort.
- **Stateless referee, per sort** (R1): each sort is one read-only request, `{version, wordId, article}` → `{correct, article, note}`. At the end of a round, one `reveal` request returns every word's article. The article of a word never reaches the browser before it is sorted or the round ends. Unlike the two other games, there is no history to replay: each word is judged on its own.
- **Kept in the browser**: shuffling, the timer, the fly-in, the counts and the review round. None of them affects a judgement (R4, R5, R8).
- **Storage**: one table, `gender_sort_sets`, with the words as validated JSONB carrying stable ids (R2).
- **Teacher**: a third section in the panel's **Juegos** tab with a word-row editor, a paste box (`el mapa` / `la cometa (juguete)` per line, R7), ↑/↓ and move-to-position. Ordering uses the same advisory-lock scheme as the other games.
- **Dev sample**: the sample set is added to the dev-only `games_seed.sql`.

## Technical Context

**Language/Version**: Java 21 (back end); TypeScript 5 strict, React 19 (front end)

**Primary Dependencies**: Spring Boot 3.5 (web, security, JDBC via `NamedParameterJdbcTemplate`), Flyway 11; TanStack Start/Router, TailwindCSS 4, Shadcn UI, lucide-react, react-i18next, `@dnd-kit/core` (already a dependency, used by lesson pages). **No new dependencies.**

**Storage**: PostgreSQL 18. One new table, `gender_sort_sets` (`V69__gender_sort_sets.sql`), with the words in a JSONB column. Rounds are never stored.

**Testing**:
- JUnit 5 pure unit test `GenderSortRulesTest`: word/hint/note normalization, lower-casing, duplicates (word + hint, folded), 10–60 limit, id keeping/assignment, judging a sort.
- `GameTextTest`, `GuessWordRulesTest` and `LetterWheelRulesTest` stay green (nothing in `GameText` changes behaviour).
- Integration test against Postgres in CI, `GenderSortIntegrationTest`: access (401/403), CRUD, validation, move and compaction, the version check, unknown word id → 422, no article in list/start responses.
- Front end: lint, build and browser verification (constitution).

**Target Platform**: Existing Linux server plus the SSR front end. Players use phones (touch) and desktops; the teacher uses a desktop.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**:
- Feedback on each sort in < 0.5 s (SC-003): one small request, and judging is a map lookup.
- The round ends within 1 s of the countdown reaching 0 (SC-006); the deadline-based `useCountdown` handles this.

**Constraints**:
- No article before the word is sorted or the round ends (FR-013, SC-005).
- Signed-in only (FR-002): `/api/v1/games/**` is already `authenticated()`.
- Nothing about rounds is stored (FR-015).
- Rules fixed in code.
- The sample set is not in production (FR-023).
- Usable with touch, mouse, keyboard and a screen reader, honouring reduced motion (FR-024, FR-025).

**Scale/Scope**: One teacher, tens of sets of up to 60 words each, a handful of players at once.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One table with JSONB words (R2). No round sessions: per-sort judging (R1). Shuffle, timer and review round are client-only (R4, R5, R8). No new dependency, no `SecurityConfig` change. Text helpers reused from `GameText` (R3). |
| II. Component-Driven UI | Pass. Named components built from Shadcn `Card`, `Button`, `Input`, `Textarea`, `Select`, `RadioGroup`, `Dialog` and `AlertDialog`: `GenderSortList`, `GenderSortStart`, `GenderSortBoard`, `FlyingWord`, `ArticleDropBox`, `GenderSortStatus`, `GenderSortResult`, and admin `GenderSortAdmin` / `GenderSortForm` / `GenderSortWordRow` / `GenderSortPasteBox`. |
| III. Evolution-Ready Architecture | Pass. API calls only in `lib/genderSort.ts`. Round state in the `useGenderSortRound` hook. Countdown from the existing `useCountdown`. Catalog entry in `lib/games.ts`. |
| Workflow: browser verification | Planned in quickstart.md: play the sample set (right, wrong + reveal, drag, tap, keyboard), let time run out, Repasar fallos, phone width with touch, reduced motion, signed-out gate, teacher paste/validation, CRUD and move. |

**Post-design re-check**: Pass. A third game in the existing `games` package and front-end games folders, one migration, one seed block, no new patterns. No complexity tracking needed.

## Project Structure

### Documentation (this feature)

```text
specs/093-gender-sort-game/
├── plan.md              # This file
├── research.md          # Phase 0 decisions (R1–R11)
├── data-model.md        # Table, words JSON, round state, validation
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # Player and teacher endpoints, error codes
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/V69__gender_sort_sets.sql   # table + order index
back-end/src/main/resources/db/dev/games_seed.sql                     # + DEV ONLY sample set (if table empty)

back-end/src/main/java/com/kuky/backend/games/
├── model/GameKind.java                             # + GENDER_SORT("gender-sort")
├── model/Article.java                              # enum EL, LA
├── model/GenderSortSet.java                        # record: id, topic, words, displayOrder, timestamps; version()
├── model/GenderSortWord.java                       # record: id, word, article, hint, note
├── service/GenderSortRules.java                    # PURE: limits, normalizeWords/topic, duplicateKey, judge(set, wordId, article)
├── service/GenderSortService.java                  # player: list, start, sort, reveal
├── service/GenderSortAdminService.java             # list, get, create, update, move, delete under advisory lock
├── repository/GenderSortSetRepository.java         # JDBC; JSONB words; order shifts; lock
├── controller/GenderSortController.java            # /api/v1/games/gender-sort/** (authenticated)
├── controller/GenderSortAdminController.java       # /api/v1/admin/games/gender-sort/sets/** (ADMIN)
├── dto/GenderSortListItem.java                     # {id, number, topic, wordCount}
├── dto/GenderSortStartResponse.java                # {id, number, total, topic, words:[{id, word, hint}], version}
├── dto/GenderSortWordCardDto.java                  # {id, word, hint} — never the article or note
├── dto/SortRequest.java / SortResponse.java        # {version, wordId, article} → {correct, article, note}
├── dto/RevealRequest.java / RevealResponse.java    # {version} → {words:[{id, article, note}]}
├── dto/GenderSortWordDto.java                      # {id?, word, article, hint, note} in admin request/response
├── dto/GenderSortAdminResponse.java                # {id, position, topic, wordCount, words, updatedAt}
├── dto/SaveGenderSortSetRequest.java               # {topic, words}
├── dto/MoveGenderSortSetRequest.java               # {position}
├── exception/GenderSortSetNotFoundException.java   # 404 GENDER_SORT_SET_NOT_FOUND
└── exception/GenderSortSetChangedException.java    # 409 GENDER_SORT_SET_CHANGED

back-end/src/main/java/com/kuky/backend/.../GlobalExceptionHandler.java   # + two codes

back-end/src/test/java/com/kuky/backend/games/
├── GenderSortRulesTest.java                        # pure
└── GenderSortIntegrationTest.java                  # CI Postgres

front-end/src/
├── assets/games/gender-sort.svg                    # new icon, same style as the others
├── lib/games.ts                                    # + catalog entry "el-o-la"
├── lib/genderSort.ts                               # API, types, shuffle(), parsePastedWords(), form mirror of limits/duplicates
├── lib/useGenderSortRound.ts                       # round hook: order, current word, sort lock, mistake pause, counts, end, review
├── routes/juegos_.el-o-la.tsx                      # list (gated)
├── routes/juegos_.el-o-la_.$setId.tsx              # start → play → result (gated)
├── components/games/
│   ├── GenderSortList.tsx                          # numbered cards: "Lista N", topic, word count
│   ├── GenderSortStart.tsx                         # topic, word count, duration choice 1/2/3 min, Empezar
│   ├── GenderSortBoard.tsx                         # DndContext; flying word between the two boxes; status bar
│   ├── FlyingWord.tsx                              # draggable word card with hint; fly-in animation (motion-reduce: none)
│   ├── ArticleDropBox.tsx                          # "el" / "la" drop target and button, key hint, right/wrong flash
│   ├── GenderSortStatus.tsx                        # right / wrong / left counts + WheelTimer-style countdown
│   ├── MistakeReveal.tsx                           # "el mapa" + note + Continuar, ~2 s
│   └── GenderSortResult.tsx                        # counts, time used, review list (mistakes first), Jugar otra vez / Repasar fallos / Siguiente
├── components/admin/games/
│   ├── GamesTab.tsx                                # + <GenderSortAdmin />
│   ├── GenderSortAdmin.tsx                         # list, ↑/↓, move-to-position, delete, Probar link
│   ├── GenderSortForm.tsx                          # create/edit dialog: topic, word rows, paste box, live validation, count
│   ├── GenderSortWordRow.tsx                       # word, el/la, hint, note, delete, row error
│   └── GenderSortPasteBox.tsx                      # textarea + Añadir; lists unrecognized lines
└── i18n/locales/es.ts, ro.ts                       # games.genderSort.* and admin.games.genderSort.*
```

**Structure Decision**: Web application (existing `back-end/` + `front-end/`). The game is added to the `games` package and to the games front-end folders from specs 091/092. No new top-level package.

## Phase 0: Research

See [research.md](research.md). No NEEDS CLARIFICATION items were left after `/speckit-clarify`. The key decisions are:
- per-sort judging with a final reveal (R1)
- JSONB words with stable ids (R2)
- lower-case words and the folded duplicate key (R3)
- client-side shuffling (R4) and countdown (R5)
- drag, tap and keys with `@dnd-kit` (R6)
- the paste syntax (R7)
- a client-only review round (R8)

## Phase 1: Design & Contracts

- [data-model.md](data-model.md): the `gender_sort_sets` table, the words JSON, entities, round state and validation.
- [contracts/api.md](contracts/api.md): the 4 player endpoints, 6 teacher endpoints and the error codes.
- [quickstart.md](quickstart.md): seed, run, and browser checks for every story.

## Complexity Tracking

No constitution violations to justify.
