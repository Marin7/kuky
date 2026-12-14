# Implementation Plan: Games section and "Adivina la palabra"

**Branch**: `091-guess-word-game` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/091-guess-word-game/spec.md`

## Summary

The site gets a **Juegos** area. Its icon sits in the header right after the B2 course icon, and a "Juegos" entry appears in the mobile menu after the courses. It is open to **signed-in accounts only**.

The first game is **"Adivina la palabra"**. The player sees the teacher's description as the clue and one tile per letter, then guesses letters with 6 lives. Accents are folded (A reveals Á); Ñ stays separate from N. A **Resolver** option lets the player type the whole word, and a wrong answer costs one life. The rules live in code in one pure class, `GuessWordRules`.

The server is the referee and plays **statelessly**: the browser sends the round's whole move history, and the server replays it. The word is only sent once the round has ended, so it can't be read during play. Nothing is stored.

The teacher manages the words in a new **Juegos** tab in the panel: add, edit, delete, and move to any position. There is no limit on the number of words.

Players either pick a word from a numbered list (letter counts only) or press **Palabra al azar**. **Siguiente** follows the list, or picks another random word.

The dummy word MARIPOSA exists only through a dev seed script.

## Technical Context

**Language/Version**: Java 21 (back end); TypeScript 5 strict, React 19 (front end)

**Primary Dependencies**: Spring Boot 3.5 (web, security, JDBC via `NamedParameterJdbcTemplate`), Flyway 11; TanStack Start/Router, TailwindCSS 4, Shadcn UI, lucide-react, react-i18next. **No new dependencies.**

**Storage**: PostgreSQL 18. One new table, `guess_word_words` (`V67__guess_word_words.sql`). Rounds are never stored.

**Testing**:
- JUnit 5 pure unit tests: `GuessWordRulesTest` covers normalization, folding, replay, win/loss, repeats and Resolver.
- Integration tests against Postgres in CI: `GuessWordIntegrationTest` covers access rules, CRUD, duplicates, move-to-position, compaction, and that the word is never in a play response before the end.
- Front end: lint, build and browser verification (constitution).

**Target Platform**: Existing Linux server plus the SSR front end; players on phones and desktops, the teacher on desktop.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**:
- Each guess answered in < 0.5 s end to end (SC-003); the server-side replay is microseconds.
- Lists of 500 words open in < 2 s (SC-007).

**Constraints**:
- The word is never sent before the round ends (FR-013).
- Signed-in only (FR-003).
- No stored round state (FR-014).
- Rules fixed in code (FR-005).
- Sample word not in production (FR-020).

**Scale/Scope**: One teacher; tens to a few hundred words; a handful of simultaneous players.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One table, no `games` table (kinds are an enum plus a front-end catalog, R7), no round sessions (stateless replay, R1), no random endpoint (client picks from the list, R4), no new dependency. The dev sample word is a plain SQL seed script, following the existing convention (R8). |
| II. Component-Driven UI | Pass. Named components for every visual piece: `GamesHeaderLink`, `GamesSignInGate`, `GameCard`, `GuessWordList`, `GuessWordBoard`, `LivesHearts`, `ClueCard`, `WordTiles`, `LetterKeyboard`, `SolveForm`, `RoundResult`, admin `GamesTab` / `GuessWordAdmin` / `GuessWordForm`, built from Shadcn `Card`, `Button`, `Input`, `Textarea`, `AlertDialog`. |
| III. Evolution-Ready Architecture | Pass. All API calls are in `lib/guessWord.ts` and `lib/games.ts` (no fetch in components). Round state is in a `useGuessWordRound` hook. The static game catalog lives in `lib/games.ts`, where a future API call would also live. |
| Workflow: browser verification | Planned in quickstart.md: play MARIPOSA (win, lose, Resolver), phone width, signed-out gate, teacher CRUD and move. |

**Post-design re-check**: Pass. The design adds a `games` package (enum, pure rules class, two services, two controllers, a repository, DTOs, three exceptions), one migration, one seed script, and front-end routes and components. Nothing violates the principles, so no complexity tracking is needed.

## Project Structure

### Documentation (this feature)

```text
specs/091-guess-word-game/
├── plan.md              # This file
├── research.md          # Phase 0 decisions (R1–R10)
├── data-model.md        # Table, entities, round state, validation
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # Player and teacher endpoints, error codes
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/V67__guess_word_words.sql   # table + UNIQUE(word) + order index
back-end/src/main/resources/db/dev/games_seed.sql                     # DEV ONLY: MARIPOSA (+ CANCIÓN, PINGÜINO, ARCO IRIS)

back-end/src/main/java/com/kuky/backend/games/
├── model/GameKind.java                        # enum GUESS_WORD ("guess-word")
├── model/GuessWord.java                       # record: id, word, description, displayOrder, timestamps
├── service/GuessWordRules.java                # PURE: limits, normalizeWord, fold, play(word, moves) → RoundState
├── service/GuessWordService.java              # player reads + play (published = all words)
├── service/GuessWordAdminService.java         # create/update/delete/move under advisory lock
├── repository/GuessWordRepository.java        # JDBC; order shifts; lock
├── controller/GuessWordController.java        # /api/v1/games/guess-word/** (authenticated)
├── controller/GuessWordAdminController.java   # /api/v1/admin/games/guess-word/** (ADMIN)
├── dto/GuessWordListItem.java                 # {id, number, letterCount}
├── dto/GuessWordStartResponse.java            # {id, number, total, description, tiles, maxLives}
├── dto/PlayRequest.java / Move.java           # {moves:[{letter}|{word}]}
├── dto/RoundStateResponse.java                # tiles, tried, wrongWords, livesLeft, status, word?, found?
├── dto/GuessWordAdminResponse.java            # {id, position, word, description, letterCount, updatedAt}
├── dto/SaveGuessWordRequest.java              # {word, description}
├── dto/MoveGuessWordRequest.java              # {position}
├── exception/GuessWordNotFoundException.java  # 404 GUESS_WORD_NOT_FOUND
├── exception/DuplicateGuessWordException.java # 409 DUPLICATE_GUESS_WORD
└── exception/GuessWordChangedException.java   # 409 GUESS_WORD_CHANGED (stale version)

back-end/src/main/java/com/kuky/backend/config/SecurityConfig.java      # + /api/v1/games/** authenticated()
back-end/src/main/java/com/kuky/backend/.../GlobalExceptionHandler.java # + three codes

back-end/src/test/java/com/kuky/backend/games/
├── GuessWordRulesTest.java                    # pure
└── GuessWordIntegrationTest.java              # CI Postgres

front-end/src/
├── assets/games/games.svg                     # new icon, course-icon style
├── lib/games.ts                               # static catalog (slug, icon, i18n keys)
├── lib/guessWord.ts                           # API calls, types, teacher-form mirror of limits/normalize
├── lib/useGuessWordRound.ts                   # round hook: moves[], calls play, derives UI state
├── routes/juegos.tsx                          # catalog (gated)
├── routes/juegos_.adivina-la-palabra.tsx      # list + Palabra al azar (gated)
├── routes/juegos_.adivina-la-palabra_.$wordId.tsx # play (?modo=lista|azar) (gated; `_` = not nested under the list)
├── routes/cuenta.tsx                          # + optional ?volver= same-site return path
├── components/games/
│   ├── GamesHeaderLink.tsx                    # icon after B2 (desktop strip)
│   ├── GamesSignInGate.tsx                    # invitation when signed out
│   ├── GameCard.tsx                           # catalog card
│   ├── GuessWordList.tsx                      # numbered cards + random button
│   ├── GuessWordBoard.tsx                     # composes the board below
│   ├── LivesHearts.tsx  ClueCard.tsx  WordTiles.tsx
│   ├── LetterKeyboard.tsx  SolveForm.tsx  RoundResult.tsx
├── components/admin/games/
│   ├── GamesTab.tsx                           # tab in AdminPanel
│   ├── GuessWordAdmin.tsx                     # list, ↑/↓, move-to-position, delete, play link
│   └── GuessWordForm.tsx                      # create/edit dialog
├── components/SiteHeader.tsx                  # + GamesHeaderLink; + "Juegos" in mobile menu
├── components/admin/AdminPanel.tsx            # + "Juegos" tab
└── i18n/locales/es.ts, ro.ts                  # games.* and admin.games.* strings
```

**Structure Decision**: Web application, with an existing `back-end/` and `front-end/`. The new top-level back-end package `games` follows the per-feature packages (`units`, `lessons`, `exams`). It is not nested under `lessons`, because games are separate from courses.

## Phase 0: Research

See [research.md](research.md). There were no NEEDS CLARIFICATION items. The key decisions are:
- stateless server-side referee (R1)
- explicit fold map so Ñ stays separate from N (R3)
- client-side random pick (R4)
- move-to-position for unlimited lists (R5)
- explicit `authenticated()` plus a front-end gate with `?volver=` (R6)
- no `games` table (R7)
- dev seed script for MARIPOSA (R8)
- the board design (R10)

## Phase 1: Design & Contracts

- [data-model.md](data-model.md): the `guess_word_words` table, entities, `RoundState`, validation and order rules.
- [contracts/api.md](contracts/api.md): the 3 player endpoints, 5 teacher endpoints and error codes.
- [quickstart.md](quickstart.md): seed, run, and browser checks for every story.

## Complexity Tracking

No constitution violations to justify.
