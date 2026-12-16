# Implementation Plan: Odd-one-out game ("El intruso")

**Branch**: `095-odd-one-out-game` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/095-odd-one-out-game/spec.md`

## Summary

A fifth game, **"El intruso"**, joins the Juegos area (specs 091–094). A teacher-made **set** holds 5–30 **groups**; each group has exactly 4 items (words or short phrases), one of them the **intruder**, and an optional explanation.

How a round plays:
- The player picks no time limit or 2 / 3 / 5 minutes. The groups of the set come one at a time in a new random order, each with its 4 items shuffled and numbered 1–4.
- The player picks the intruder with a click, a tap or a key 1–4. The server judges the pick and returns the intruder and the explanation.
- A right pick moves on after about 2 s (or at once with Continuar/Enter). A wrong pick waits for Continuar/Enter.
- The round ends when every group is answered or the time runs out. There is no Terminar (clarified).
- The result lists every group: answered ones with the intruder, the wrong pick and the explanation; unanswered ones as "Sin responder", without their answer (clarified: **no end-of-round reveal**).
- **Repasar fallos** replays the wrong and unanswered groups.

How it is built, reusing specs 091–094:
- **Rules in code**: one pure class, `OddOneOutRules`, normalizes and validates sets and judges a pick. The limits and checks are mirrored in `lib/oddOneOut.ts` for the teacher's live checks.
- **Stateless referee, per pick** (R1): each pick is one read-only request, `{version, groupId, itemId}` → `{correct, intruderId, explanation}`. That request is the **only** way an intruder leaves the server; there is no reveal endpoint.
- **Kept in the browser**: shuffling, the optional timer, the counts, the result list and the review round (R5–R8).
- **Storage**: one table, `odd_one_out_sets` (`V71`), with the groups as validated JSONB carrying stable group and item ids (R2, R3).
- **Teacher**: a new section in the panel's **Juegos** tab with a group-row editor (4 item fields, intruder radio, explanation), a paste box (`perro, gato, *mesa*, caballo | La mesa no es un animal.`, R9), ↑/↓, move-to-position, delete and **Probar**. Ordering uses the same advisory-lock scheme as the other games (R10).
- **Dev sample**: a sample set is added to the dev-only `games_seed.sql`.

## Technical Context

**Language/Version**: Java 21 (back end); TypeScript 5 strict, React 19 (front end)

**Primary Dependencies**: Spring Boot 3.5 (web, security, JDBC via `NamedParameterJdbcTemplate`), Flyway 11; TanStack Start/Router, TailwindCSS 4, Shadcn UI, lucide-react, react-i18next. **No new dependencies** (no drag-and-drop in this game).

**Storage**: PostgreSQL 18. One new table, `odd_one_out_sets` (`V71__odd_one_out_sets.sql`), with the groups in a JSONB column. Rounds are never stored.

**Testing**:
- JUnit 5 pure unit test `OddOneOutRulesTest`: topic/item/explanation normalization, case and accents kept, forbidden `,` `*` `|`, exactly 4 items, intruder index 0–3, duplicates within a group (folded, Ñ ≠ N), 5–30 limit, group/item id keeping and reassignment, judging a pick (right, wrong, unknown group, item of another group).
- `GameTextTest` and the other rules tests stay green (`GameText` is reused unchanged).
- Integration test against Postgres in CI, `OddOneOutIntegrationTest`: access (401/403), CRUD, validation (422/400), move and compaction, the version check (409), unknown group/item → 422, missing set → 404, **no intruder or explanation in list/start responses**.
- Front end: lint, build and browser verification (constitution).

**Target Platform**: Existing Linux server plus the SSR front end. Players use phones (touch) and desktops; the teacher uses a desktop.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**:
- Feedback on each pick in < 0.5 s (SC-003): one small request, and judging is a lookup in at most 30 groups.
- A timed round ends within 1 s of the countdown reaching 0 (SC-006): the deadline-based `useCountdown`.

**Constraints**:
- No intruder or explanation before the group is answered, not even at the end of the round (FR-015, SC-005).
- Signed-in only (FR-002): `/api/v1/games/**` is already `authenticated()`; no `SecurityConfig` change.
- Nothing about rounds is stored (FR-018).
- The sample set is not in production (FR-028).
- Usable with touch, mouse, keyboard and a screen reader, honouring reduced motion (FR-029, FR-030).

**Scale/Scope**: One teacher, tens of sets of up to 30 groups each, a handful of players at once.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One table with JSONB groups (R2). No round sessions and no reveal endpoint: per-pick judging only (R1). Shuffle, timer, result and review round are client-only (R5–R8). No new dependency, no `SecurityConfig` change. Text helpers reused from `GameText` and `shuffle` from `lib/choiceSort.ts` (R4, R5). |
| II. Component-Driven UI | Pass. Named components built from Shadcn `Card`, `Button`, `Input`, `Textarea`, `RadioGroup`, `Dialog` and `AlertDialog`: `OddOneOutListPage`, `OddOneOutList`, `OddOneOutGamePage`, `OddOneOutStart`, `OddOneOutBoard`, `OddOneOutItemButton`, `OddOneOutFeedback`, `OddOneOutStatus`, `OddOneOutResult`, and admin `OddOneOutAdmin` / `OddOneOutForm` / `OddOneOutGroupRow` / `OddOneOutPasteBox`. |
| III. Evolution-Ready Architecture | Pass. API calls only in `lib/oddOneOut.ts`. Round state in the `useOddOneOutRound` hook. Countdown from the existing `useCountdown`, display from the existing `WheelTimer`. Catalog entry in `lib/games.ts`. |
| Workflow: browser verification | Planned in quickstart.md: play the sample set (right, wrong + Continuar, keys 1–4, Enter), let time run out, Repasar fallos, phone width, reduced motion, signed-out gate, teacher paste/validation, CRUD, move and Probar. |

**Post-design re-check**: Pass. A fifth game in the existing `games` package and front-end games folders, one migration, one seed block, no new patterns. No complexity tracking needed.

## Project Structure

### Documentation (this feature)

```text
specs/095-odd-one-out-game/
├── plan.md              # This file
├── research.md          # Phase 0 decisions (R1–R13)
├── data-model.md        # Table, groups JSON, round state, validation
├── quickstart.md        # Validation guide
├── contracts/
│   └── api.md           # Player and teacher endpoints, error codes
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/V71__odd_one_out_sets.sql   # table + order index
back-end/src/main/resources/db/dev/games_seed.sql                     # + DEV ONLY sample set (if table empty)

back-end/src/main/java/com/kuky/backend/games/
├── model/GameKind.java                              # + ODD_ONE_OUT("odd-one-out")
├── model/OddOneOutSet.java                          # record: id, topic, groups, displayOrder, timestamps; version(), group(id)
├── model/OddOneOutGroup.java                        # record: id, items, intruderId, explanation; item(id)
├── model/OddOneOutItem.java                         # record: id, text
├── service/OddOneOutRules.java                      # PURE: limits, normalizeTopic/Groups, duplicateKey, judge(set, groupId, itemId)
├── service/OddOneOutService.java                    # player: list, start, pick (read-only)
├── service/OddOneOutAdminService.java               # list, get, create, update, move, delete under advisory lock
├── repository/OddOneOutSetRepository.java           # JDBC; JSONB groups; order shifts; lock
├── controller/OddOneOutController.java              # /api/v1/games/odd-one-out/** (authenticated)
├── controller/OddOneOutAdminController.java         # /api/v1/admin/games/odd-one-out/sets/** (ADMIN)
├── dto/OddOneOutListItem.java                       # {id, number, topic, groupCount}
├── dto/OddOneOutStartResponse.java                  # {id, number, total, topic, groups:[{id, items:[{id, text}]}], version}
├── dto/OddOneOutGroupCardDto.java                   # {id, items} — never the intruder or explanation
├── dto/OddOneOutItemDto.java                        # {id, text} (player and teacher responses)
├── dto/PickRequest.java / PickResponse.java         # {version, groupId, itemId} → {correct, intruderId, explanation}
├── dto/OddOneOutItemInputDto.java                   # teacher request item {id?, text}
├── dto/OddOneOutGroupDto.java                       # teacher request: {id?, items:[OddOneOutItemInputDto×4], intruderIndex, explanation}
├── dto/OddOneOutAdminGroupDto.java                  # teacher response: {id, items, intruderIndex, explanation}
├── dto/OddOneOutAdminResponse.java                  # {id, position, topic, groupCount, groups, updatedAt}
├── dto/SaveOddOneOutSetRequest.java                 # {topic, groups}
├── dto/MoveOddOneOutSetRequest.java                 # {position}
├── exception/OddOneOutSetNotFoundException.java     # 404 ODD_ONE_OUT_SET_NOT_FOUND
└── exception/OddOneOutSetChangedException.java      # 409 ODD_ONE_OUT_SET_CHANGED

back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java   # + two codes

back-end/src/test/java/com/kuky/backend/games/
├── OddOneOutRulesTest.java                          # pure
└── OddOneOutIntegrationTest.java                    # CI Postgres

front-end/src/
├── assets/games/odd-one-out.svg                     # new icon, same style as the others
├── lib/games.ts                                     # + catalog entry "el-intruso"
├── lib/oddOneOut.ts                                 # API, types, limits, validateGroups(), parsePastedGroups(), duplicateKey — mirrors OddOneOutRules
├── lib/useOddOneOutRound.ts                         # round hook: order, item shuffle, pick lock, feedback pause, counts, timer, end, review
├── routes/juegos_.el-intruso.tsx                    # list (gated), noindex
├── routes/juegos_.el-intruso_.$setId.tsx            # start → play → result (gated), noindex
├── routes/robots[.]txt.ts                           # already Disallows /juegos (covers the new pages) — verify only
├── components/games/
│   ├── OddOneOutListPage.tsx                        # gate + list fetch
│   ├── OddOneOutList.tsx                            # numbered cards: "Lista N", topic, group count
│   ├── OddOneOutGamePage.tsx                        # gate + start/board/result switch, changed/gone/network messages
│   ├── OddOneOutStart.tsx                           # topic, group count, timer choice none/2/3/5, Empezar
│   ├── OddOneOutBoard.tsx                           # progress, 4 item buttons, key handler 1–4 / Enter, aria-live
│   ├── OddOneOutItemButton.tsx                      # numbered <button>; right/wrong colour + icon after the pick
│   ├── OddOneOutFeedback.tsx                        # ¡Correcto! / No: el intruso es X, explanation, Continuar
│   ├── OddOneOutStatus.tsx                          # right / wrong counts, "Grupo N de M", WheelTimer when timed
│   └── OddOneOutResult.tsx                          # counts, time used, group list (wrong + unanswered first), Repasar fallos / Jugar otra vez / Siguiente
├── components/admin/games/
│   ├── GamesTab.tsx                                 # + <OddOneOutAdmin />
│   ├── OddOneOutAdmin.tsx                           # list, ↑/↓, move-to-position, delete, Probar link
│   ├── OddOneOutForm.tsx                            # create/edit dialog: topic, group rows, paste box, live validation, count
│   ├── OddOneOutGroupRow.tsx                        # 4 item inputs, intruder radio, explanation, delete, row errors
│   └── OddOneOutPasteBox.tsx                        # textarea + Añadir; lists rejected lines with reasons
└── i18n/locales/es.ts, ro.ts                        # games.oddOneOut.* and admin.games.oddOneOut.*
```

**Structure Decision**: Web application (existing `back-end/` + `front-end/`). The game is added to the `games` package and to the games front-end folders from specs 091–094. No new top-level package. Unlike the choice-sort kinds, this is its own game with its own table, because its instances have a different shape (groups of 4 rather than single items with a choice).

## Phase 0: Research

See [research.md](research.md). No NEEDS CLARIFICATION items were left after `/speckit-clarify`. The key decisions are:
- per-pick judging, no reveal (R1)
- JSONB groups with an `intruderId` per group (R2)
- stable group and item ids, intruder sent by index from the teacher form (R3)
- item text rules and the folded duplicate key (R4)
- client-side shuffling of groups and items (R5), optional countdown (R6), feedback timing and keys (R7)
- a client-only result and review round (R8)
- the paste syntax (R9)

## Phase 1: Design & Contracts

- [data-model.md](data-model.md): the `odd_one_out_sets` table, the groups JSON, entities, round state and validation.
- [contracts/api.md](contracts/api.md): the 3 player endpoints, 6 teacher endpoints and the error codes.
- [quickstart.md](quickstart.md): seed, run, and browser checks for every story.

## Complexity Tracking

No constitution violations to justify.
