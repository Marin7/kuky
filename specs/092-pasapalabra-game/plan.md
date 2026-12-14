# Implementation Plan: Letter-wheel word game ("La rueda de letras")

**Branch**: `092-pasapalabra-game` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/092-pasapalabra-game/spec.md`

## Summary

A second game, **"La rueda de letras"**, joins the Juegos area from spec 091. A teacher-made **wheel** holds 10–27 letters of the Spanish alphabet. Each letter has one word, a clue, and the hint "Empieza por X" or "Contiene la X".

How a game plays:
- The player answers one active letter at a time, or presses **Pasar**. Passed letters come back on the next lap.
- A wrong answer is final, and the right word is shown for about 3 seconds.
- The game ends when no letter is pending, on **Terminar**, or when the player's optional timer (3/5/10 min) runs out.

How it is built, reusing what spec 091 put in place:
- **Rules in code**: one pure class, `LetterWheelRules`, holds every rule.
- **Stateless server-side referee**: the browser sends the game's whole answer history, the server judges it, and it returns a letter's word only once that letter is answered wrong, or every word once the game is finished.
- **Passing and the timer** don't affect any judgement, so they stay in the browser.
- **Storage**: one table, `letter_wheels`, with the letters as validated JSONB.
- **Teacher**: a second section in the panel's **Juegos** tab, with a 27-row editor, ↑/↓ and move-to-position. Same advisory-lock ordering as for the words of "Adivina la palabra".
- **Dev sample**: the sample wheel is a dev-only seed.

## Technical Context

**Language/Version**: Java 21 (back end); TypeScript 5 strict, React 19 (front end)

**Primary Dependencies**: Spring Boot 3.5 (web, security, JDBC via `NamedParameterJdbcTemplate`), Flyway 11; TanStack Start/Router, TailwindCSS 4, Shadcn UI, lucide-react, react-i18next. **No new dependencies.**

**Storage**: PostgreSQL 18. One new table, `letter_wheels` (`V68__letter_wheels.sql`), with letters in a JSONB column. Games are never stored.

**Testing**:
- JUnit 5 pure unit tests: `LetterWheelRulesTest` covers normalization, letter fit (starts/contains, Ñ ≠ N, accents), answer matching, judging the history, finishing and secrecy.
- `GameTextTest` covers the shared helpers extracted from `GuessWordRules`.
- `GuessWordRulesTest` stays green.
- Integration test against Postgres in CI: `LetterWheelIntegrationTest` covers access, CRUD, validation, move-to-position and compaction, the version check, and that no word leaks before it may.
- Front end: lint, build and browser verification (constitution).

**Target Platform**: Existing Linux server plus the SSR front end; players on phones and desktops, the teacher on desktop.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**:
- Each answer or pass gives feedback in < 0.5 s (SC-003). Passing is local; an answer is one request, and judging ≤ 27 answers takes microseconds.
- A timed game ends within 1 s of time running out (SC-006).

**Constraints**:
- No word before its letter is done or the game ends (FR-013, SC-005).
- Signed-in only (FR-002); `/api/v1/games/**` is already `authenticated()`.
- Nothing about games is stored (FR-015).
- Rules fixed in code (FR-005 to FR-012).
- The sample wheel is not in production (FR-025).
- The TV show's name and look are not used.

**Scale/Scope**: One teacher; tens of wheels, each with up to 27 letters; a handful of players at once.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One table with JSONB letters (R2), no game sessions (stateless replay, R1), passing and the timer client-only (R4, R5), no new dependency, no change to `SecurityConfig`. Shared character helpers are extracted from `GuessWordRules`, not duplicated (R3). |
| II. Component-Driven UI | Pass. Named components: `LetterWheelList`, `LetterWheelStart`, `LetterWheelBoard`, `LetterRing`, `WheelClue`, `WheelAnswerForm`, `WheelScore`, `WheelTimer`, `WheelResult`, admin `LetterWheelAdmin` / `LetterWheelForm` / `WheelLetterRow`, all built from Shadcn `Card`, `Button`, `Input`, `Textarea`, `Select`, `Dialog`, `AlertDialog`. |
| III. Evolution-Ready Architecture | Pass. API calls only in `lib/letterWheel.ts`; game state in the `useLetterWheelGame` hook; countdown in `useCountdown`; the catalog entry in `lib/games.ts`. |
| Workflow: browser verification | Planned in quickstart.md: play the sample wheel (right, wrong + reveal, pass and lap, Terminar), with a timer until it expires, phone width, signed-out gate, teacher editor validation, CRUD and move. |

**Post-design re-check**: Pass. The design adds a second game to the existing `games` package and front-end games folders, one migration, one seed block, and no new patterns. No complexity tracking is needed.

## Project Structure

### Documentation (this feature)

```text
specs/092-pasapalabra-game/
├── plan.md              # This file
├── research.md          # Phase 0 decisions (R1–R10)
├── data-model.md        # Table, letters JSON, game state, validation
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # Player and teacher endpoints, error codes
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/V68__letter_wheels.sql   # table + order index
back-end/src/main/resources/db/dev/games_seed.sql                 # + DEV ONLY sample wheel (if table empty)

back-end/src/main/java/com/kuky/backend/games/
├── model/GameKind.java                          # + LETTER_WHEEL("letter-wheel")
├── model/LetterWheel.java                       # record: id, topic, letters, displayOrder, timestamps; version()
├── model/WheelLetter.java                       # record: letter, mode (STARTS|CONTAINS), word, clue
├── service/GameText.java                        # NEW, PURE: shared fold/collapse/allowed-chars, extracted from GuessWordRules
├── service/GuessWordRules.java                  # uses GameText (behaviour unchanged)
├── service/LetterWheelRules.java                # PURE: limits, normalizeLetters/topic, fits, matches, judge(letters, answers, end)
├── service/LetterWheelService.java              # player: list, start, play
├── service/LetterWheelAdminService.java         # list, get, create, update, move, delete under advisory lock
├── repository/LetterWheelRepository.java        # JDBC; JSONB letters; order shifts; lock
├── controller/LetterWheelController.java        # /api/v1/games/letter-wheel/** (authenticated)
├── controller/LetterWheelAdminController.java   # /api/v1/admin/games/letter-wheel/wheels/** (ADMIN)
├── dto/LetterWheelListItem.java                 # {id, number, topic, letterCount}
├── dto/LetterWheelStartResponse.java            # {id, number, total, topic, letters:[{letter, mode, clue}], version}
├── dto/WheelPlayRequest.java / WheelAnswerDto.java    # {version, answers:[{letter, answer}], end}
├── dto/WheelClueDto.java                        # {letter, mode, clue} inside the start response
├── dto/WheelStateResponse.java / WheelLetterStateDto.java
├── dto/WheelLetterDto.java                      # {letter, mode, word, clue} in admin request/response
├── dto/LetterWheelAdminResponse.java            # {id, position, topic, letterCount, letters, updatedAt}
├── dto/SaveLetterWheelRequest.java              # {topic, letters:[{letter, mode, word, clue}]}
├── dto/MoveLetterWheelRequest.java              # {position}
├── exception/LetterWheelNotFoundException.java  # 404 LETTER_WHEEL_NOT_FOUND
└── exception/LetterWheelChangedException.java   # 409 LETTER_WHEEL_CHANGED

back-end/src/main/java/com/kuky/backend/.../GlobalExceptionHandler.java   # + two codes

back-end/src/test/java/com/kuky/backend/games/
├── GameTextTest.java                            # pure
├── LetterWheelRulesTest.java                    # pure
└── LetterWheelIntegrationTest.java              # CI Postgres

front-end/src/
├── assets/games/letter-wheel.svg                # new icon, same style as guess-word.svg
├── lib/games.ts                                 # + catalog entry "rueda-de-letras"
├── lib/letterWheel.ts                           # API, types, nextPending(), teacher-form mirror of limits/fits
├── lib/useLetterWheelGame.ts                    # game hook: answers[], active letter, pass, reveal pause, end
├── lib/useCountdown.ts                          # deadline-based countdown (keeps running in background tabs)
├── routes/juegos_.rueda-de-letras.tsx           # list (gated)
├── routes/juegos_.rueda-de-letras_.$wheelId.tsx # start screen → play → result (gated)
├── components/games/
│   ├── LetterWheelList.tsx                      # numbered cards: "Rueda N", topic, letter count
│   ├── LetterWheelStart.tsx                     # topic, letter count, timer choice (Sin tiempo / 3 / 5 / 10 min), Empezar
│   ├── LetterWheelBoard.tsx                     # composes ring + centre panel + score/timer
│   ├── LetterRing.tsx                           # letters in a circle, 4 states (icon + colour)
│   ├── WheelClue.tsx                            # "Empieza por X"/"Contiene la X", clue, revealed word on a miss
│   ├── WheelAnswerForm.tsx                      # input, Comprobar, Pasar, Continuar during reveal
│   ├── WheelScore.tsx  WheelTimer.tsx
│   └── WheelResult.tsx                          # counts, time left, per-letter table, Jugar otra vez / Siguiente
├── components/admin/games/
│   ├── GamesTab.tsx                             # + <LetterWheelAdmin />
│   ├── LetterWheelAdmin.tsx                     # list, ↑/↓, move-to-position, delete, Probar link
│   ├── LetterWheelForm.tsx                      # create/edit dialog: topic + 27 rows, live validation, filled count
│   └── WheelLetterRow.tsx                       # one letter: mode select, word, clue, row error
└── i18n/locales/es.ts, ro.ts                    # games.letterWheel.* and admin.games.letterWheel.*
```

**Structure Decision**: Web application (existing `back-end/` + `front-end/`). The game is added to the `games` package and the games front-end folders created by spec 091. No new top-level package.

## Phase 0: Research

See [research.md](research.md). There were no NEEDS CLARIFICATION items left after `/speckit-clarify`. The key decisions are:
- stateless judging of the answer history (R1)
- JSONB letters in one table (R2)
- shared `GameText` helpers (R3)
- passing kept client-side (R4)
- a deadline-based client timer (R5)
- the ring layout on phones (R8)

## Phase 1: Design & Contracts

- [data-model.md](data-model.md): the `letter_wheels` table, the letters JSON, entities, game state and validation.
- [contracts/api.md](contracts/api.md): the 3 player endpoints, 6 teacher endpoints and error codes.
- [quickstart.md](quickstart.md): seed, run, and browser checks for every story.

## Complexity Tracking

No constitution violations to justify.
