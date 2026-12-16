---
description: "Task list for 095 — Odd-one-out game (\"El intruso\")"
---

# Tasks: Odd-one-out game ("El intruso")

**Input**: Design documents from `specs/095-odd-one-out-game/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R13), data-model.md, contracts/api.md, quickstart.md

**Tests**: Included, following the repo's convention for game features (specs 091–094):
- pure unit test `OddOneOutRulesTest`, which the request explicitly asks for (runs locally)
- `GameTextTest` and the other rules tests must stay green
- `OddOneOutIntegrationTest`, which runs in CI against Postgres and is skipped locally

**Organization**: Tasks are grouped by user story:
- US1 Play a round, including the optional timer, result and Repasar fallos (P1)
- US2 Find the game in the Juegos area (P2)
- US3 Teacher manages sets (P3)

**Comment rule**: when a comment cites this feature, write **"spec 095"**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US3 from spec.md

## Path Conventions

- Back-end package: `back-end/src/main/java/com/kuky/backend/games/`
- Back-end tests: `back-end/src/test/java/com/kuky/backend/games/`
- Front end: `front-end/src/`
- Closest existing model for nearly every file: the choice-sort game (`ChoiceSort*` classes, `lib/choiceSort.ts`, `lib/useChoiceSortRound.ts`, `components/games/ChoiceSort*`, `components/admin/games/ChoiceSort*`). Unlike it, this game has **no kind** in paths or tables, and **no reveal** endpoint.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The table, the dev-only sample set and the error codes every story uses.

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V71__odd_one_out_sets.sql` with table `odd_one_out_sets` (data-model.md):
  - Columns: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `topic TEXT NOT NULL DEFAULT '' CHECK (char_length(topic) <= 60)`, `groups JSONB NOT NULL CHECK (CASE WHEN jsonb_typeof(groups) = 'array' THEN jsonb_array_length(groups) BETWEEN 5 AND 30 ELSE false END)` (keep V69's comment on why `CASE`, not `AND`), `display_order INT NOT NULL`, `created_at`/`updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
  - A non-unique index `odd_one_out_sets_display_order_idx` on `display_order`, with V69's comment on why it is not unique.
  - Insert **no rows**. Header comment: spec 095, the rules live in `OddOneOutRules`, the groups JSON shape `[{id, items:[{id, text}×4], intruderId, explanation}]`, the live site starts empty, and the sample set is in `db/dev/games_seed.sql`.
- [X] T002 [P] Append a DEV ONLY block to `back-end/src/main/resources/db/dev/games_seed.sql` and update its header comment to mention "El intruso" (research R12):
  - Insert one set with topic `'Mezcla'` at `display_order` 0, only `WHERE NOT EXISTS (SELECT 1 FROM odd_one_out_sets)`.
  - Build `groups` with `jsonb_build_array`/`jsonb_build_object` and `gen_random_uuid()` ids, so each group's `intruderId` equals one of its items' ids (e.g. a `WITH` of item ids per group, or literal UUIDs written once and reused).
  - Six groups:
    - perro, gato, *mesa*, caballo | "La mesa no es un animal."
    - el mapa, el día, *la mano*, el problema | "Las demás palabras terminan en -a pero son masculinas."
    - hablar, cantar, *comer*, bailar | "Comer es un verbo en -er; los demás, en -ar."
    - tener, *hablar*, ir, ser | "Hablar es regular; los demás son irregulares."
    - *aver*, haber, hacer, hablar | "«Aver» no existe: se escribe «haber» o «a ver»."
    - ser alto, ser médico, *estar cansado*, ser de Madrid | no explanation
  - Every group must satisfy data-model.md (4 items, no `,` `*` `|`, no folded duplicates).
- [X] T003 [P] Create `OddOneOutSetNotFoundException` (error `ODD_ONE_OUT_SET_NOT_FOUND`, message "Esta lista ya no existe.") in `back-end/src/main/java/com/kuky/backend/games/exception/OddOneOutSetNotFoundException.java` and `OddOneOutSetChangedException` (error `ODD_ONE_OUT_SET_CHANGED`, message "Esta lista ha cambiado.") in `back-end/src/main/java/com/kuky/backend/games/exception/OddOneOutSetChangedException.java`. Model them on `ChoiceSortSetNotFoundException.java` and `ChoiceSortSetChangedException.java`.
- [X] T004 Map both exceptions in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java`, next to the `CHOICE_SORT_SET_*` handlers: `ODD_ONE_OUT_SET_NOT_FOUND` → 404 and `ODD_ONE_OUT_SET_CHANGED` → 409. Add both codes to the Games part of the "Error responses" note in `CLAUDE.md` ("spec 095: `ODD_ONE_OUT_SET_NOT_FOUND` **404**, `ODD_ONE_OUT_SET_CHANGED` **409** (the set was edited after the round started)").

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The pure rules, the model, the repository and the front-end API module that every story builds on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 [P] Add `ODD_ONE_OUT("odd-one-out")` to `back-end/src/main/java/com/kuky/backend/games/model/GameKind.java` and update its Javadoc ("specs 091–095"; for `ODD_ONE_OUT` the instances are the sets of groups).
- [X] T006 [P] Create the model records (data-model.md):
  - `OddOneOutItem(UUID id, String text)` in `back-end/src/main/java/com/kuky/backend/games/model/OddOneOutItem.java`
  - `OddOneOutGroup(UUID id, List<OddOneOutItem> items, UUID intruderId, String explanation)` with `Optional<OddOneOutItem> item(UUID)` and `int intruderIndex()`, in `back-end/src/main/java/com/kuky/backend/games/model/OddOneOutGroup.java`
  - `OddOneOutSet(UUID id, String topic, List<OddOneOutGroup> groups, int displayOrder, Instant createdAt, Instant updatedAt)` with `version()` = `updatedAt.toString()` and `Optional<OddOneOutGroup> group(UUID)`, in `back-end/src/main/java/com/kuky/backend/games/model/OddOneOutSet.java`
- [X] T007 Create the **pure** final class `back-end/src/main/java/com/kuky/backend/games/service/OddOneOutRules.java` (no Spring, no I/O; data-model.md "Validation"; research R3/R4). Its Javadoc must say that the limits, the forbidden characters and `duplicateKey` are mirrored in `front-end/src/lib/oddOneOut.ts` — keep identical.
  - Constants: `MIN_GROUPS = 5`, `MAX_GROUPS = 30`, `ITEMS_PER_GROUP = 4`, `TOPIC_MAX = 60`, `ITEM_MAX = 40`, `EXPLANATION_MAX = 200`, `FORBIDDEN_ITEM_CHARS = ",*|"`.
  - `normalizeTopic(String)` → `GameText.normalizePlainText(raw, TOPIC_MAX, false, "El tema")`.
  - `record ItemInput(String id, String text)`, `record GroupInput(String id, List<ItemInput> items, Integer intruderIndex, String explanation)` and `List<OddOneOutGroup> normalizeGroups(List<GroupInput>)`, applying, in order, the rules and Spanish messages of data-model.md:
    - the count (5–30, the message saying the range and the current count)
    - per group: null; not exactly 4 items
    - per item: `normalizePlainText(text, ITEM_MAX, true, "El elemento")`, then the forbidden characters
    - `intruderIndex` null or outside 0–3
    - duplicates by `duplicateKey`, naming both 1-based item numbers
    - the explanation: `normalizePlainText(…, EXPLANATION_MAX, false, "La explicación")`
    - prefix per-group errors with "Grupo N: " and per-item errors with "Grupo N, elemento M: ".
  - Ids: one `Set<UUID>` for the whole set (groups and items). Keep an id when it parses and is unused, else `UUID.randomUUID()`. `intruderId` = the id of `items[intruderIndex]`. Keep the order as sent.
  - `String duplicateKey(String text)` = `GameText.fold(GameText.collapse(text).toUpperCase(Locale.ROOT))`.
  - `record Judgement(boolean correct, UUID intruderId, String explanation)` and `Judgement judge(OddOneOutSet set, String groupId, String itemId)`: a blank or malformed `groupId`, or one not in the set → `IllegalArgumentException("Ese grupo no es de esta lista.")`; an `itemId` that is not an item of **that** group → `IllegalArgumentException("Ese elemento no es de este grupo.")`.
- [X] T008 Write `back-end/src/test/java/com/kuky/backend/games/OddOneOutRulesTest.java` (JUnit 5, pure):
  - Items: "  Perú " → "Perú" (case and accents kept); "a  ver" → "a ver"; empty, 41 characters, "sí, claro", "*mesa*" and "a|b" refused with a message starting "Grupo 1, elemento N:".
  - Groups: 3 or 5 items refused; `intruderIndex` null, -1 and 4 refused; explanation 201 characters refused; empty explanation → `""`.
  - Duplicates: "Café" + "cafe" refused naming both items; "año" + "ano" accepted (Ñ ≠ N); "haber" + "a ver" accepted.
  - Count: 4 and 31 groups refused with the count in the message; 5 and 30 accepted.
  - Ids: valid unique group and item ids kept; an id repeated across a group and an item, or "abc", replaced; `intruderId` follows `intruderIndex` after reassignment.
  - `judge`: right and wrong picks with the explanation returned either way; an unknown group, a malformed group id, an unknown item, and an item of another group → `IllegalArgumentException`.
  - Topic: over 60 refused, null → `""`.
- [X] T009 Create `back-end/src/main/java/com/kuky/backend/games/repository/OddOneOutSetRepository.java`, mirroring `ChoiceSortSetRepository.java` **without** the kind parameter:
  - `lockOrder()` with `pg_advisory_xact_lock(hashtextextended('odd-one-out-order', 0))`
  - `findAllOrdered()`, `findById(UUID)`, `count()`
  - `insert(String topic, List<OddOneOutGroup> groups, int displayOrder)`
  - `update(UUID, String topic, List<OddOneOutGroup>)`, which sets `updated_at = now()`
  - `shiftRange(from, to, delta)`, `setOrder(UUID, int)`, `delete(UUID)`, `compactAfter(int)`

  Read and write `groups` as JSONB through the injected `ObjectMapper` (`CAST(:groups AS jsonb)`), with ids as strings, in the shape of data-model.md.
- [X] T010 [P] Create `front-end/src/lib/oddOneOut.ts` (contracts/api.md; research R4–R9), modelled on `lib/choiceSort.ts`:
  - Constants mirroring `OddOneOutRules`: `ODD_ONE_OUT_MIN_GROUPS = 5`, `ODD_ONE_OUT_MAX_GROUPS = 30`, `ODD_ONE_OUT_ITEMS = 4`, `ODD_ONE_OUT_TOPIC_MAX = 60`, `ODD_ONE_OUT_ITEM_MAX = 40`, `ODD_ONE_OUT_EXPLANATION_MAX = 200`, `FORBIDDEN_ITEM_CHARS = [",", "*", "|"]`. Plus `TIMER_CHOICES = [0, 2, 3, 5] as const` (minutes, 0 = none) and `RIGHT_MS = 2000`.
  - Types: `OddOneOutListItem {id, number, topic, groupCount}`, `OddOneOutItem {id, text}`, `OddOneOutGroupCard {id, items}`, `OddOneOutStart {id, number, total, topic, groups, version}`, `PickResult {correct, intruderId, explanation}`, and the admin types `AdminOddOneOutGroup {id, items, intruderIndex, explanation}`, `AdminOddOneOutSet {id, position, topic, groupCount, groups, updatedAt}`, `OddOneOutInput {topic, groups:[{id?, items:[{id?, text}], intruderIndex, explanation}]}`.
  - Player API calls with `credentials: "include"`, throwing the same typed `ApiError` as `choiceSort.ts`: `getOddOneOutSets()`, `startOddOneOutSet(id)`, `pickItem(id, version, groupId, itemId)`.
  - Admin API calls: `adminListOddOneOutSets()`, `adminGetOddOneOutSet(id)`, `adminCreateOddOneOutSet(input)`, `adminUpdateOddOneOutSet(id, input)`, `adminMoveOddOneOutSet(id, position)`, `adminDeleteOddOneOutSet(id)`.
  - Re-export or import `shuffle` from `@/lib/choiceSort` (research R5); do not copy it.
  - `duplicateKey(text)` built on the same `fold` as `choiceSort.ts` (comment: mirrors `OddOneOutRules`).

**Checkpoint**: The rules are tested, the table exists and the API module compiles. Story work can start.

---

## Phase 3: User Story 1 - Play a round (Priority: P1) 🎯 MVP

**Goal**: A signed-in player plays a set group by group, gets per-pick feedback with the explanation, and sees a result with Repasar fallos, Jugar otra vez and Siguiente.

**Independent Test**: quickstart.md "Story 1" and "Errors" on the seeded "Mezcla" set, opened directly at `/juegos/el-intruso/{id}`.

### Back end for User Story 1

- [X] T011 [P] [US1] Create the player DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `OddOneOutListItem(UUID id, int number, String topic, int groupCount)`
  - `OddOneOutItemDto(UUID id, String text)`
  - `OddOneOutGroupCardDto(UUID id, List<OddOneOutItemDto> items)` — Javadoc: never the intruder or explanation
  - `OddOneOutStartResponse(UUID id, int number, int total, String topic, List<OddOneOutGroupCardDto> groups, String version)`
  - `PickRequest(@NotBlank version, @NotBlank groupId, @NotBlank itemId)` with Spanish messages like `SortRequest`
  - `PickResponse(boolean correct, UUID intruderId, String explanation)`
- [X] T012 [US1] Create `back-end/src/main/java/com/kuky/backend/games/service/OddOneOutService.java` (`@Transactional(readOnly = true)`), modelled on `ChoiceSortService` without kinds and **without `reveal`**:
  - `list()`: number = `displayOrder + 1`, groupCount = `groups().size()`.
  - `start(String id)`: groups and items in the teacher's order, `total` = `repository.count()`.
  - `pick(String id, PickRequest)`: load, compare `version` (≠ → `OddOneOutSetChangedException`), then `OddOneOutRules.judge`.
  - Malformed id → `OddOneOutSetNotFoundException`.
  - Class Javadoc: an intruder leaves the server only through `pick` (spec 095, clarified).
- [X] T013 [US1] Create `back-end/src/main/java/com/kuky/backend/games/controller/OddOneOutController.java` at `/api/v1/games/odd-one-out`, with `GET /sets`, `GET /sets/{id}` and `POST /sets/{id}/pick` (`@Valid @RequestBody`). Path ids are strings, as in `ChoiceSortController`. No `SecurityConfig` change: `/api/v1/games/**` is already `authenticated()`.
- [X] T014 [US1] Create `back-end/src/test/java/com/kuky/backend/games/OddOneOutIntegrationTest.java`, modelled on `ChoiceSortIntegrationTest.java` (same CI-only setup and helpers). Player part:
  - 401 signed out on all three endpoints
  - list numbering and `groupCount`
  - the start response JSON contains no `intruderId`, `intruderIndex` or `explanation` anywhere (assert on the raw body)
  - a right and a wrong pick
  - a stale version → 409 `ODD_ONE_OUT_SET_CHANGED`
  - an item of another group or an unknown group → 422
  - an empty body or a blank `itemId` → 400
  - a malformed or unknown set id → 404 `ODD_ONE_OUT_SET_NOT_FOUND`

  Insert test sets directly through the repository.

### Front end for User Story 1

- [X] T015 [US1] Create the round hook `front-end/src/lib/useOddOneOutRound.ts` (data-model.md "Round state"; research R5–R8), modelled on `useChoiceSortRound.ts`:
  - `phase` START → PLAYING → FINISHED; `minutes` (0/2/3/5, default 0, kept for review rounds)
  - Start: shuffle the group ids passing the previous group order, and shuffle each group's item ids passing **that group's previous item order** (kept in a ref keyed by group id, so a replayed group never shows its items in the same arrangement). When timed, set the deadline from `minutes`; always record `startedAt` for "time used".
  - `pick(itemId)` under a single-pick lock (ref + `pending`): call `pickItem`; store `feedback` and `results[groupId]`; after a right pick, schedule `continue()` in `RIGHT_MS`; after a wrong one, wait.
  - `continue()` (Continuar/Enter): clear the timer, go to the next group, or FINISHED after the last.
  - Time up via `useCountdown`: FINISHED at once, ignoring any in-flight response.
  - Map errors like `mapError` (401 → `signedOut`, 404 → `gone`, 409 `ODD_ONE_OUT_SET_CHANGED` → `changed`, else `network`). On `network`, keep the group in play and release the lock.
  - At FINISHED, build the result list: groups of the round with `RIGHT`/`WRONG`/`UNANSWERED`, sorted wrong, unanswered, right. **No reveal request.**
  - `playAgain()` (all groups), `reviewMistakes()` (wrong + unanswered ids), `reload()`.
  - A polite announcement string for the live region.
- [X] T016 [P] [US1] Create `front-end/src/components/games/OddOneOutItemButton.tsx`: a real `<button type="button">` showing the number badge (1–4) and the item text (wrapping).
  - States: idle; picked-wrong (red + lucide `X`); intruder (green + `Check`); dimmed once answered.
  - `disabled` while pending or answered; the accessible name includes the number and the text.
  - `motion-reduce:transition-none` on colour transitions.
- [X] T017 [P] [US1] Create `front-end/src/components/games/OddOneOutFeedback.tsx`: "¡Correcto!" or "No. El intruso es «X»", the explanation when non-empty, and a **Continuar** button that receives focus after a wrong pick (Enter also works via the board's key handler).
- [X] T018 [P] [US1] Create `front-end/src/components/games/OddOneOutStatus.tsx`: "Grupo N de M", right/wrong counts, and the existing `WheelTimer` when the round is timed with `warnAt={10}`, `urgentAt={10}` and `announceAt={[30, 10]}`, as in `ChoiceSortStatus` (FR-011: the look changes in the last 10 s).
- [X] T019 [P] [US1] Create `front-end/src/components/games/OddOneOutStart.tsx`, modelled on `ChoiceSortStart.tsx`: "Lista N", topic, `t("games.oddOneOut.groupCount", {count})`, a timer choice (Sin límite / 2 / 3 / 5 min; "Sin límite" preselected, or the previous choice in a review round), and **Empezar**. A review round shows "Repaso: N grupos".
- [X] T020 [US1] Create `front-end/src/components/games/OddOneOutBoard.tsx`:
  - `OddOneOutStatus`, the current group's four `OddOneOutItemButton`s in the shuffled order (a 2×2 grid from `sm`, one column below), and `OddOneOutFeedback` once answered.
  - A `keydown` listener: `1`–`4` pick by shown position while unanswered; `Enter` continues while feedback shows.
  - An `aria-live="polite"` region fed by the hook's announcement.
  - The group change fades in, disabled with `motion-reduce`.
  - No Terminar button.
- [X] T021 [P] [US1] Create `front-end/src/components/games/OddOneOutResult.tsx`, modelled on `ChoiceSortResult.tsx`:
  - right / wrong / unanswered counts and time used
  - the list of groups in the hook's order: each shows its 4 items; for answered groups the intruder highlighted (green + check), the wrong pick marked (red + X) and the explanation; for unanswered groups the label "Sin responder" and no intruder
  - buttons **Repasar fallos** (only when wrong + unanswered > 0), **Jugar otra vez** and **Siguiente**
  - the result is announced on mount
- [X] T022 [US1] Create `front-end/src/components/games/OddOneOutGamePage.tsx`, modelled on `ChoiceSortGamePage.tsx`:
  - `GamesSignInGate`, then the hook. Render `OddOneOutStart` / `OddOneOutBoard` / `OddOneOutResult` by phase.
  - The error panels "Esta lista ha cambiado" (+ Jugar otra vez, reloading the set), "Esta lista ya no existe" (+ link to `/juegos/el-intruso`), and sign-in on `signedOut`; a transient network message on `network`.
  - **Siguiente**: fetch the list, open the set with `number + 1`, or go to `/juegos/el-intruso` after the last.
- [X] T023 [US1] Create the route `front-end/src/routes/juegos_.el-intruso_.$setId.tsx`, a thin wrapper like `juegos_.el-o-la_.$setId.tsx`: a `seo` head with title "El intruso — Destino: Español", path `/juegos/el-intruso`, `robots: noindex, nofollow`; render `<OddOneOutGamePage setId={setId} />`. Do not edit `routeTree.gen.ts` by hand.
- [X] T024 [US1] Add the player strings under `games.oddOneOut` in `front-end/src/i18n/locales/es.ts` and `ro.ts`: start, timer options, status, feedback, Continuar, result labels, "Sin responder", review, errors and announcements. Put every player string under `games.oddOneOut` (unlike the choice-sort kinds, there is no shared block to reuse). Counts use i18next plurals: `groupCount_one`/`groupCount_other` in `es.ts` ("{{count}} grupo"/"{{count}} grupos") and `groupCount_one`/`groupCount_few`/`groupCount_other` in `ro.ts` ("{{count}} grup"/"{{count}} grupuri"/"{{count}} de grupuri"), like `games.genderSort.itemCount_*`.
- [ ] T025 [US1] Verify in the browser: quickstart.md "Story 1", "Errors" and "Accessibility and layout" on the seeded set. Check the network tab: no intruder in the start response, and no request after the round ends.

**Checkpoint**: The game is fully playable at its URL. This is the MVP.

---

## Phase 4: User Story 2 - Find the game in the Juegos area (Priority: P2)

**Goal**: The game shows up in the Juegos catalog with its own icon and lists the sets as numbered cards.

**Independent Test**: quickstart.md "Story 2", plus header icon → Juegos → El intruso → card → start.

- [X] T026 [P] [US2] Create the icon `front-end/src/assets/games/odd-one-out.svg`, matching the 96×96 rounded-square gradient style of the other game icons with its own gradient: four small white tiles, one of them tilted or a different colour.
- [X] T027 [US2] Add the game to the catalog in `front-end/src/lib/games.ts`:
  - Widen `GameKey` with `"oddOneOut"`, `slug` with `"el-intruso"` and `kind` with `"ODD_ONE_OUT"`.
  - Append `{slug: "el-intruso", kind: "ODD_ONE_OUT", icon: oddOneOutIcon, nameKey: "games.oddOneOut.name", descriptionKey: "games.oddOneOut.description", howToKey: "games.oddOneOut.howTo"}`.
  - Update the header comment (specs 091–095). Add the `name`/`description`/`howTo` strings to `es.ts`/`ro.ts`. Check that `components/games/GameCard.tsx` links correctly for the new slug.
- [X] T028 [P] [US2] Create `front-end/src/components/games/OddOneOutList.tsx`, modelled on `ChoiceSortList.tsx`: numbered cards "Lista N", the topic when non-empty, `t("games.oddOneOut.groupCount", {count})`, each linking to `/juegos/el-intruso/{id}`; the `games.oddOneOut.empty` message when empty. Never an item.
- [X] T029 [US2] Create `front-end/src/components/games/OddOneOutListPage.tsx` (modelled on `ChoiceSortListPage.tsx`: `GamesSignInGate`, game header with icon/name/how-to, `OddOneOutList` fed by `getOddOneOutSets()`, back link to `/juegos`) and the route `front-end/src/routes/juegos_.el-intruso.tsx` (`noindex, nofollow` head, renders it).
- [X] T030 [US2] Verify in the browser, quickstart.md "Story 2":
  - five games on `/juegos`; the cards
  - the signed-out invitation on `/juegos/el-intruso` and on a set URL, and returning after sign-in
  - the empty message

  Confirm that `front-end/src/routes/robots[.]txt.ts`'s `Disallow: /juegos` covers the new paths (no change expected).

**Checkpoint**: Players can find the game without knowing a URL.

---

## Phase 5: User Story 3 - Teacher manages sets (Priority: P3)

**Goal**: Paula creates (typing or pasting), edits, reorders, deletes and plays sets from the panel's Juegos tab.

**Independent Test**: quickstart.md "Story 3".

### Back end for User Story 3

- [X] T031 [P] [US3] Create the admin DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `OddOneOutGroupDto(String id, List<OddOneOutItemInputDto> items, Integer intruderIndex, String explanation)`, where `OddOneOutItemInputDto(String id, String text)` is the request item
  - `OddOneOutAdminGroupDto(UUID id, List<OddOneOutItemDto> items, int intruderIndex, String explanation)` for responses
  - `OddOneOutAdminResponse(UUID id, int position, String topic, int groupCount, List<OddOneOutAdminGroupDto> groups, Instant updatedAt)`
  - `SaveOddOneOutSetRequest(String topic, List<OddOneOutGroupDto> groups)`
  - `MoveOddOneOutSetRequest(@NotNull Integer position)`
- [X] T032 [US3] Create `back-end/src/main/java/com/kuky/backend/games/service/OddOneOutAdminService.java` (class-level `@Transactional`), modelled on `ChoiceSortAdminService` without kinds:
  - `list()`, `get(id)`
  - `create(req)`: lock order, normalize, insert at `count()`
  - `update(id, req)`: normalize, update
  - `move(id, position)`: lock; clamp to 1..n; `shiftRange` + `setOrder`; return the full list
  - `delete(id)`: lock; delete; `compactAfter`

  Map request DTOs to `OddOneOutRules.GroupInput`/`ItemInput`. Unknown or malformed id → `OddOneOutSetNotFoundException`.
- [X] T033 [US3] Create `back-end/src/main/java/com/kuky/backend/games/controller/OddOneOutAdminController.java` at `/api/v1/admin/games/odd-one-out/sets`: `GET /`, `GET /{id}`, `POST /` (201), `PUT /{id}`, `PUT /{id}/position`, `DELETE /{id}` (204). Already covered by the `/api/v1/admin/**` ADMIN matcher.
- [X] T034 [US3] Extend `back-end/src/test/java/com/kuky/backend/games/OddOneOutIntegrationTest.java` with the teacher part:
  - 403 for a USER on every admin endpoint
  - create → 201 with normalized texts, ids and `intruderIndex`; appended last
  - update keeps the ids sent and bumps the version (a pick with the old version → 409)
  - 422 for 4 groups, 3 items, a forbidden character, a duplicate, and a missing intruder
  - move to 1 and clamping beyond n
  - delete → 204 and positions 0..n-1 again
  - get of an unknown id → 404
  - 400 `VALIDATION_ERROR` for an unreadable admin body (e.g. `"groups": "x"`) and for `PUT /{id}/position` with `{}`

### Front end for User Story 3

- [X] T035 [US3] Add the form helpers to `front-end/src/lib/oddOneOut.ts`, mirroring `OddOneOutRules` (keep identical):
  - `OddOneOutDraft` / `GroupDraft {id?, items:[{id?, text}×4], intruderIndex: number | null, explanation}`
  - `validateGroups(topic, groups)` → per-row problems (`empty`, `tooLong`, `forbidden`, `duplicate` with both item numbers, `noIntruder`, `explanationTooLong`), a topic problem, a count problem (5–30 with the current count), and `ok`
  - `parsePastedGroups(text)` → `{groups, rejected:[{line, text, reason: "count" | "marker"}]}` per research R9: split at the first `|`, items by `,`, trimmed, exactly 4 non-empty items, exactly one wrapped in `*…*`, blank lines ignored
- [X] T036 [P] [US3] Create `front-end/src/components/admin/games/OddOneOutGroupRow.tsx`: row number, four `Input`s (maxLength 40), a `RadioGroup` choosing the intruder (each radio labelled "Intruso" plus the item number), an explanation `Input` with a counter (200), a delete button, and the row's problems listed under it in Spanish.
- [X] T037 [P] [US3] Create `front-end/src/components/admin/games/OddOneOutPasteBox.tsx`, modelled on `ChoiceSortPasteBox.tsx`: a `Textarea` with the example line `perro, gato, *mesa*, caballo | La mesa no es un animal.` as placeholder and help text, plus **Añadir**. It calls `parsePastedGroups`, appends the accepted groups and lists the rejected lines with their line number and reason.
- [X] T038 [US3] Create `front-end/src/components/admin/games/OddOneOutForm.tsx`, modelled on `ChoiceSortForm.tsx`: a create/edit `Dialog` with the topic, `OddOneOutPasteBox`, the list of `OddOneOutGroupRow`s, **Añadir grupo**, a group counter "N / 5–30", and live `validateGroups`. **Guardar** is disabled until `ok`; server 422 messages are shown as they come. Group and item ids are preserved when editing.
- [X] T039 [US3] Create `front-end/src/components/admin/games/OddOneOutAdmin.tsx`, modelled on `ChoiceSortAdmin.tsx`: the section title "El intruso", the list (Lista N, topic, group count), **Nueva lista**, edit, ↑/↓, move-to-position, delete with an `AlertDialog` confirm, and a **Probar** link to `/juegos/el-intruso/{id}`. Add `<OddOneOutAdmin />` after the choice-sort sections in `front-end/src/components/admin/games/GamesTab.tsx`, and its strings under `admin.games.oddOneOut` in `es.ts` only (the panel is Spanish; `ro.ts` has no `admin.games` block).
- [X] T040 [US3] Verify in the browser: quickstart.md "Story 3" (paste with valid and rejected lines, duplicates, ñ, forbidden characters, count limit, save, move, Probar, delete, 403 for a USER).

**Checkpoint**: Paula can author the game's content without help.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T041 [P] Update `CLAUDE.md`:
  - Extend the **Games** note with "El intruso" (spec 095, `V71__odd_one_out_sets.sql`): JSONB groups with ids kept across edits, 5–30 groups of exactly 4 items, `intruderId` per group, items 1–40 without `,` `*` `|`, the `duplicateKey` (folded, Ñ ≠ N), per-pick stateless judging with **no reveal** (unanswered groups never disclosed), no Terminar, client-only shuffle/timer/result/review round, the `odd-one-out-order` lock, the paste syntax, and the dev-only sample in `games_seed.sql`.
  - Add rows for `/juegos/el-intruso` and `/juegos/el-intruso/{id}` to "Current pages", and mention the "El intruso" section in the `/panel` Juegos tab description.
- [X] T042 Run `cd front-end && npm run lint && npm run format` and `npm run build`; fix issues in the new files.
- [X] T043 Run `cd back-end && ./gradlew build`. `OddOneOutRulesTest`, `GameTextTest` and the other rules tests must pass locally; the integration tests run in CI.
- [ ] T044 Final pass on the whole of quickstart.md in the browser, at desktop width and at 375 px with touch emulation, signed in as a USER and as the teacher.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies. T004 depends on T003.
- **Foundational (Phase 2)**: depends on Phase 1 (T009 needs the table from T001). Blocks all stories.
- **US1 (Phase 3)**: depends on Phase 2 only.
- **US2 (Phase 4)**: depends on Phase 2. Its list page links to the US1 game page, so the full click path needs US1.
- **US3 (Phase 5)**: depends on Phase 2. **Probar** opens the US1 game page.
- **Polish (Phase 6)**: after the stories you ship.

### Within Each Story

- Back end: DTOs → service → controller → integration test.
- Front end: hook / lib helpers → leaf components [P] → page/board/form → route → browser check.
- T034 extends the file created by T014: run it after T014.
- T035 edits `lib/oddOneOut.ts` from T010: run it after T010.

### Parallel Opportunities

- Setup: T002 and T003 in parallel (T001 first if the seed is tried right away).
- Foundational: T005, T006 and T010 in parallel; T007 → T008 and T009.
- US1: T011 in parallel with the front-end leaf components T016–T019 and T021.
- US2 can be built alongside US1 by another person once Phase 2 is done.
- US3: back end (T031–T034) and front end (T035–T039) in parallel; T036 and T037 in parallel.

## Parallel Example: User Story 1

```text
Task: "T011 Player DTOs in back-end/src/main/java/com/kuky/backend/games/dto/"
Task: "T016 OddOneOutItemButton in front-end/src/components/games/OddOneOutItemButton.tsx"
Task: "T017 OddOneOutFeedback in front-end/src/components/games/OddOneOutFeedback.tsx"
Task: "T018 OddOneOutStatus in front-end/src/components/games/OddOneOutStatus.tsx"
Task: "T019 OddOneOutStart in front-end/src/components/games/OddOneOutStart.tsx"
Task: "T021 OddOneOutResult in front-end/src/components/games/OddOneOutResult.tsx"
```

## Parallel Example: User Story 3

```text
Task: "T031 Admin DTOs in back-end/src/main/java/com/kuky/backend/games/dto/"
Task: "T036 OddOneOutGroupRow in front-end/src/components/admin/games/OddOneOutGroupRow.tsx"
Task: "T037 OddOneOutPasteBox in front-end/src/components/admin/games/OddOneOutPasteBox.tsx"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2.
2. Phase 3 (US1), played on the seeded set at its URL.
3. Stop and validate with quickstart.md "Story 1".

### Incremental Delivery

1. US1 → a playable game (seeded content).
2. US2 → discoverable from the Juegos page.
3. US3 → Paula authors her own sets; the live site becomes useful (production starts empty).
4. Polish → `CLAUDE.md`, lint/build, full quickstart pass.

### Notes

- Never send an intruder or explanation outside the `pick` response; the integration test asserts it on raw JSON.
- Keep `OddOneOutRules` and `lib/oddOneOut.ts` identical in limits, forbidden characters and `duplicateKey`.
- Commit after each phase or logical group.
