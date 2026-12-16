---
description: "Task list for 093 — Gender-sort game (\"¿El o la?\")"
---

# Tasks: Gender-sort game ("¿El o la?")

**Input**: Design documents from `specs/093-gender-sort-game/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R11), data-model.md, contracts/api.md, quickstart.md

**Tests**: Included, following the repo's convention for back-end features (specs 091/092):
- pure unit test `GenderSortRulesTest` (runs locally)
- `GameTextTest`, `GuessWordRulesTest` and `LetterWheelRulesTest` must stay green
- `GenderSortIntegrationTest`, which runs in CI against Postgres and is skipped locally

**Organization**: Tasks are grouped by user story:
- US1 Play a round, including the countdown and Repasar fallos (P1)
- US2 Find the game in the Juegos area (P2)
- US3 Teacher manages word sets (P3)

**Comment rule**: when a comment cites this feature, write **"spec 093"**.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US3 from spec.md

## Path Conventions

- Back-end package: `back-end/src/main/java/com/kuky/backend/games/` (created by spec 091)
- Back-end tests: `back-end/src/test/java/com/kuky/backend/games/`
- Front end: `front-end/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The table, the dev-only sample set and the error codes every story uses.

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V69__gender_sort_sets.sql` with table `gender_sort_sets` (data-model.md):
  - Columns: `id UUID PK DEFAULT gen_random_uuid()`, `topic TEXT NOT NULL DEFAULT '' CHECK (char_length(topic) <= 60)`, `words JSONB NOT NULL CHECK (CASE WHEN jsonb_typeof(words) = 'array' THEN jsonb_array_length(words) BETWEEN 10 AND 60 ELSE false END)`, `display_order INT NOT NULL`, `created_at`/`updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
  - A non-unique index `gender_sort_sets_display_order_idx` on `display_order`.
  - Insert **no rows**. Add a header comment like V68's: spec 093, rules in `GenderSortRules`, the live site starts empty, and the sample set is in `db/dev/games_seed.sql`.
- [X] T002 [P] Append a third block to the dev-only `back-end/src/main/resources/db/dev/games_seed.sql` and update its header comment to mention all three games (research R11):
  - Insert one set at `display_order` 0 with topic `'Primeras palabras'`, only `WHERE NOT EXISTS (SELECT 1 FROM gender_sort_sets)`.
  - `words` is a JSONB array of about 20 `{"id","word","article","hint","note"}` entries: lower-case words, `gen_random_uuid()`-style literal UUIDs, `"EL"`/`"LA"`.
  - Include el mapa, el día and el problema, each with a short note ("Termina en -a, pero es masculino."); la mano and la foto, la moto, la radio, each with a note.
  - Include el agua with the note "Es femenina, pero lleva el en singular: las aguas." and el águila with a similar note.
  - Include el cometa (hint "astronomía") and la cometa (hint "juguete").
  - Plain words: el sofá, la canción, el corazón, la nariz, el lápiz, la leche, el coche, la calle, el árbol, la flor.
  - Every entry must satisfy the rules in data-model.md.
- [X] T003 [P] Create `GenderSortSetNotFoundException` (error `GENDER_SORT_SET_NOT_FOUND`, message "Esta lista ya no existe.") in `back-end/src/main/java/com/kuky/backend/games/exception/GenderSortSetNotFoundException.java` and `GenderSortSetChangedException` (error `GENDER_SORT_SET_CHANGED`, message "Esta lista ha cambiado.") in `back-end/src/main/java/com/kuky/backend/games/exception/GenderSortSetChangedException.java`. Model them on `LetterWheelNotFoundException.java` and `LetterWheelChangedException.java`.
- [X] T004 Map both exceptions in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java`, next to the `LETTER_WHEEL_*` handlers: `GENDER_SORT_SET_NOT_FOUND` → 404 and `GENDER_SORT_SET_CHANGED` → 409. Add both codes to the Games part of the "Error responses" note in `CLAUDE.md` ("spec 093: …").

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The pure rules, the model, the repository and the front-end API module that every story builds on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 [P] Add `GENDER_SORT("gender-sort")` to `back-end/src/main/java/com/kuky/backend/games/model/GameKind.java` and update its Javadoc ("specs 091–093", "Today three games"; for `GENDER_SORT` the instances are the word sets).
- [X] T006 [P] Create the models:
  - enum `Article { EL, LA }` in `back-end/src/main/java/com/kuky/backend/games/model/Article.java`
  - record `GenderSortWord(UUID id, String word, Article article, String hint, String note)` in `back-end/src/main/java/com/kuky/backend/games/model/GenderSortWord.java`
  - record `GenderSortSet(UUID id, String topic, List<GenderSortWord> words, int displayOrder, Instant createdAt, Instant updatedAt)` with `version()` = `updatedAt.toString()` (as in `LetterWheel`), plus `Optional<GenderSortWord> word(UUID id)`, in `back-end/src/main/java/com/kuky/backend/games/model/GenderSortSet.java`
- [X] T007 Create the **pure** final class `back-end/src/main/java/com/kuky/backend/games/service/GenderSortRules.java` (no Spring, no I/O; data-model.md; research R1/R3). Its Javadoc must say that the limits and `duplicateKey` are mirrored in `front-end/src/lib/genderSort.ts` — keep identical.
  - Constants: `MIN_WORDS = 10`, `MAX_WORDS = 60`, `TOPIC_MAX = 60`, `WORD_MAX = 30`, `HINT_MAX = 40`, `NOTE_MAX = 150`.
  - `normalizeTopic(String)` → `GameText.normalizePlainText(raw, TOPIC_MAX, false, "El tema")`; null gives `""`.
  - `record WordInput(String id, String word, Article article, String hint, String note)` and `List<GenderSortWord> normalizeWords(List<WordInput>)`:
    - null list → error
    - `word` = `GameText.normalizeWordText(raw, 1, WORD_MAX, 1).toLowerCase(Locale.ROOT)`
    - `article` null → error
    - `hint` = `normalizePlainText(raw, HINT_MAX, false, "La pista")`
    - `note` = `normalizePlainText(raw, NOTE_MAX, false, "La nota")`
    - `id` kept when it parses as a UUID not used by an earlier row, otherwise `UUID.randomUUID()`
    - count 10–60, the message saying the range and the current count ("Una lista necesita entre 10 y 60 palabras (tiene N).")
    - duplicates by `duplicateKey` → "Las palabras X y Y están repetidas." (1-based)
    - every per-row error is an `IllegalArgumentException` whose message starts with `"Palabra N: "` (→ 422)
    - order is kept as sent
  - `String duplicateKey(String word, String hint)` = `GameText.fold(word.toUpperCase(Locale.ROOT)) + "|" + GameText.fold(GameText.collapse(hint).toUpperCase(Locale.ROOT))`.
  - `record Judgement(boolean correct, Article article, String note)` and `Judgement judge(GenderSortSet set, String wordId, Article chosen)`: blank or non-UUID `wordId`, a word not in the set, or a null `chosen` → `IllegalArgumentException` (→ 422).
- [X] T008 [P] Write `back-end/src/test/java/com/kuky/backend/games/GenderSortRulesTest.java` (JUnit 5, pure), covering quickstart.md "Automated checks":
  - Word: "  Águila " → "águila"; "fin de semana" accepted; "mapa2", "-mapa", "ma--pa" and 31 characters refused with a message starting "Palabra 1:"; a null article refused.
  - Hint 41 / note 151 characters refused; empty hint and note → `""`.
  - Count: 9 and 61 refused; 10 and 60 accepted.
  - Duplicates: ("cometa","juguete") + ("Cometa","astronomía") accepted; ("cometa","") + ("COMETA","") refused naming both rows; ("canción","") + ("cancion","") refused (accents folded); ("año","") + ("ano","") accepted (Ñ ≠ N).
  - Ids: a valid unique id kept; a repeated id or "abc" replaced by a fresh UUID.
  - `judge`: right and wrong for both articles, the note returned either way; an unknown or malformed `wordId` → `IllegalArgumentException`.
  - Topic: over 60 refused, null → `""`.
- [X] T009 Create `back-end/src/main/java/com/kuky/backend/games/repository/GenderSortSetRepository.java`, mirroring `LetterWheelRepository.java` method for method:
  - `lockOrder()` with `pg_advisory_xact_lock(hashtextextended('gender-sort-order', 0))`
  - `findAllOrdered()`, `findById(UUID)`, `count()`
  - `insert(String topic, List<GenderSortWord> words, int displayOrder)`
  - `update(UUID, String topic, List<GenderSortWord>)`, which sets `updated_at = now()`
  - `shiftRange(from, to, delta)`, `setOrder(UUID, int)`, `delete(UUID)`, `compactAfter(int)`

  Read and write `words` as JSONB through the injected `ObjectMapper` (`CAST(:words AS jsonb)`), with `article` as its enum name and `id` as a string.
- [X] T010 [P] Create `front-end/src/lib/genderSort.ts` (research R3–R8, contracts/api.md), importing `API_ORIGIN` from `@/lib/api` like `lib/letterWheel.ts`:
  - Constants mirroring `GenderSortRules`: `GENDER_SORT_MIN_WORDS = 10`, `GENDER_SORT_MAX_WORDS = 60`, `GENDER_SORT_TOPIC_MAX = 60`, `GENDER_SORT_WORD_MAX = 30`, `GENDER_SORT_HINT_MAX = 40`, `GENDER_SORT_NOTE_MAX = 150`; plus `DURATION_CHOICES = [1, 2, 3] as const` (minutes) and `MISTAKE_MS = 2000`.
  - Types: `Article = "EL" | "LA"`, `GenderSortListItem`, `GenderSortCard {id, word, hint}`, `GenderSortStart {id, number, total, topic, words: GenderSortCard[], version}`, `SortResult {correct, article, note}`, `RevealedWord {id, article, note}`.
  - Player API calls with `credentials: "include"`, throwing a typed error that carries the HTTP status and the `error` code: `getGenderSortSets()`, `startGenderSortSet(id)`, `sortWord(id, version, wordId, article)`, `revealGenderSortSet(id, version)`.
  - Pure `shuffle<T>(items: T[], previous?: T[]): T[]` (Fisher–Yates). When `previous` holds the same items, and there are at least 2, shuffle again until the order differs. Two distinct items always settle within a few tries.
  - `duplicateKey(word, hint)` built on `fold` from `lib/guessWord.ts` (comment: mirrors `GenderSortRules`).
  - `articleLabel(a)` → `"el"` / `"la"`.

**Checkpoint**: The rules are tested, the table exists and the API module compiles. Story work can start.

---

## Phase 3: User Story 1 - Play a round (Priority: P1) 🎯 MVP

**Goal**: A signed-in player opens a set, picks 1/2/3 minutes, sorts the flying words into **el**/**la** by drag, tap or keyboard, sees right/wrong feedback (the right article and note after a mistake), and gets a result with a review list, **Jugar otra vez**, **Repasar fallos** and **Siguiente**.

**Independent Test**: quickstart.md "US1 — play", "Timer", "Phone" and "Reduced motion" on the sample set, opened directly at `/juegos/el-o-la/{id}`.

### Back end for User Story 1

- [X] T011 [P] [US1] Create the player DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `GenderSortListItem(String id, int number, String topic, int wordCount)`
  - `GenderSortWordCardDto(String id, String word, String hint)`
  - `GenderSortStartResponse(String id, int number, int total, String topic, List<GenderSortWordCardDto> words, String version)`
  - `SortRequest(String version, String wordId, Article article)` and `SortResponse(boolean correct, Article article, String note)`
  - `RevealRequest(String version)`, `RevealResponse(List<RevealedWordDto> words)` and `RevealedWordDto(String id, Article article, String note)`

  The card DTO must have **no** article or note field (FR-013).
- [X] T012 [US1] Create `back-end/src/main/java/com/kuky/backend/games/service/GenderSortService.java`, modelled on `LetterWheelService.java`:
  - `list()` numbers the sets 1..n in order.
  - `start(String id)` parses the id leniently (malformed → `GenderSortSetNotFoundException`) and returns the cards in the teacher's order, with `number`/`total`/`version`.
  - `sort(String id, SortRequest)`: load, require a non-blank `version` (422), compare it with `set.version()` (→ `GenderSortSetChangedException`), then `GenderSortRules.judge`.
  - `reveal(String id, RevealRequest)`: the same checks, then every word's `{id, article, note}`.
  - Read-only; `@Transactional(readOnly = true)`.
- [X] T013 [US1] Create `back-end/src/main/java/com/kuky/backend/games/controller/GenderSortController.java` under `/api/v1/games/gender-sort` (`GameKind.GENDER_SORT.slug()`), modelled on `LetterWheelController.java`: `GET /sets`, `GET /sets/{id}`, `POST /sets/{id}/sort`, `POST /sets/{id}/reveal`. No `SecurityConfig` change: `/api/v1/games/**` is already `authenticated()`.
- [X] T014 [P] [US1] Write `back-end/src/test/java/com/kuky/backend/games/GenderSortIntegrationTest.java` (CI Postgres, same base class and setup as `LetterWheelIntegrationTest.java`). Player part:
  - signed out → 401 on all four endpoints; a `USER` can list, start, sort and reveal
  - list and start JSON contain no `article` and no `note` key
  - sort right/wrong returns the article and note
  - stale `version` → 409 `GENDER_SORT_SET_CHANGED`; unknown/malformed set id → 404; a foreign `wordId` → 422; `"article":"LOS"` → 400 `VALIDATION_ERROR`

  Insert fixtures through the repository. The admin part is added in T033.

### Front end for User Story 1

- [X] T015 [P] [US1] Add the Spanish strings under `games.genderSort` in `front-end/src/i18n/locales/es.ts`, and the same keys in `ro.ts` (translated; `en.ts` has no games strings, like specs 091/092):
  - name "¿El o la?"; description; howTo
  - empty "Todavía no hay listas"; card "Lista {{number}}"; wordCount "{{count}} palabras"
  - start: duration label, "{{count}} min", Empezar
  - board: el/la box labels with key hints ("← o E", "→ o L"), drag help, right/wrong/left counters, mistake text, Continuar
  - aria announcements: correct; wrong with the article; 30 s left; 10 s left; time up; round over
  - result: right/wrong/not-sorted counts, time used, review title, the "not sorted" tag, Jugar otra vez, Repasar fallos, Siguiente
  - changed/gone messages with their actions
  - `networkError` ("No se pudo comprobar, inténtalo de nuevo") and `retry` ("Reintentar")
  - `sr.timeLeft` (read out by `WheelTimer`, see T021)

  "el" and "la" are never translated (FR-026).
- [X] T016 [US1] Create `front-end/src/lib/useGenderSortRound.ts`, the round hook implementing the "Round in progress" state machine in data-model.md:
  - Input: the start response.
  - Exposes: `phase`, `minutes`/`setMinutes`, `start(wordIds?)`, `current` (card), `sort(article)`, `mistake`, `continueAfterMistake()`, counts, `secondsLeft`, `reveal`/`results`, `playAgain()`, `reviewMistakes()`, `missedIds`.
  - Uses `shuffle(ids, previousOrder)` and `useCountdown(deadline, onExpire)` from `lib/useCountdown.ts`; the deadline is set when the first word is shown.
  - `sort` ignores calls while `pending`, `mistake` is shown or `phase !== "PLAYING"`.
  - A response arriving after time-up or after the round ended is ignored.
  - Wrong → `mistake` for `MISTAKE_MS`, cleared early by `continueAfterMistake()`.
  - End (all sorted or expiry) → `revealGenderSortSet`, then `FINISHED`.
  - Error mapping: 409 → `CHANGED`, 404 → `GONE`, 401 → a `signedOut` flag.
  - A network error (no HTTP response) clears `pending`, sets an `error: "network"` message shown on the board, and keeps the same word in play so it can be sorted again (like `useLetterWheelGame`). A network error on `reveal` offers **Reintentar** on the result screen instead of a result.
  - `reviewMistakes()` → `START` with the missed ids; `playAgain()` → `START` with all ids. The last `minutes` is kept.
- [X] T017 [P] [US1] Create `front-end/src/components/games/GenderSortStart.tsx`: the topic (when non-empty), "{{count}} palabras" (the round's count, so a review round shows its smaller number), a duration choice of 1/2/3 min as a Shadcn `RadioGroup` or toggle buttons with the current value preselected, and **Empezar** (autofocus).
- [X] T018 [P] [US1] Create `front-end/src/components/games/FlyingWord.tsx`:
  - A `useDraggable` (`@dnd-kit/core`) card showing the word large, the hint below in muted text when present, `touch-action: none` and a grab cursor.
  - Keyed by word id so each new word replays a fly-in keyframe (from above, fade + scale; define it with Tailwind `@keyframes` in the component or in `front-end/src/styles.css`), with `motion-reduce:animate-none`.
  - Never renders an article.
- [X] T019 [P] [US1] Create `front-end/src/components/games/ArticleDropBox.tsx`:
  - A `useDroppable` box that is also a `<button type="button">`; clicking it sorts the current word.
  - Shows the big "el"/"la" label and its key hint.
  - Highlighted while a dragged word is over it.
  - After a sort, a short right/wrong flash with a ✓/✗ lucide icon (not colour alone).
  - Disabled while not playable.
- [X] T020 [P] [US1] Create `front-end/src/components/games/MistakeReveal.tsx`: "**el** agua" (the article stressed), the note when present, and a **Continuar** button (autofocus, Enter works). It sits in place of the flying word during the pause.
- [X] T021 [P] [US1] Create `front-end/src/components/games/GenderSortStatus.tsx`: right ✓ / wrong ✗ / left counts plus the countdown. Reuse `components/games/WheelTimer.tsx`, generalising it with optional props `warnAt` (default 30), `urgentAt` (default 10), `announceAt` (default `[60, 30, 10]`) and `announceKey` (default `"games.letterWheel.sr.timeLeft"`), so La rueda de letras is unchanged. For ¿El o la? pass `warnAt={10}`, `urgentAt={10}`, `announceAt={[30, 10]}` and `announceKey="games.genderSort.sr.timeLeft"`.
- [X] T022 [US1] Create `front-end/src/components/games/GenderSortBoard.tsx`, composing the play screen:
  - One `DndContext` with `PointerSensor` (activation distance 6 px). `onDragEnd` over "EL"/"LA" → `sort`; outside both → nothing.
  - Layout: `GenderSortStatus` on top, the two `ArticleDropBox`es side by side (el left, la right), and the `FlyingWord` or `MistakeReveal` between/above them. It must fit a 375 px screen without scrolling (SC-004).
  - A `keydown` listener on `window`, active only while playing and when the target is not an input: ArrowLeft/`e` → EL, ArrowRight/`l` → LA, Enter → continue a mistake.
  - A visually hidden `aria-live="polite"` region announcing the new word, the result of each sort, time up and the end (time-left announcements come from `WheelTimer` only).
  - The network-error message from the hook (T016), shown under the word.
- [X] T023 [P] [US1] Create `front-end/src/components/games/GenderSortResult.tsx`:
  - Counts (right, wrong, not sorted) and the time used (m:ss).
  - The review list: every word of the round as "el/la word" (hint in muted text), mistakes first with ✗ and a highlight, then not sorted (tagged), then right ✓, each with its note when present.
  - Buttons **Jugar otra vez**, **Repasar fallos** (only when there are missed words) and **Siguiente**.
- [X] T024 [US1] Create the route `front-end/src/routes/juegos_.el-o-la_.$setId.tsx`, modelled on `juegos_.rueda-de-letras_.$wheelId.tsx`:
  - `noindex` head and `GamesSignInGate`.
  - Loads `startGenderSortSet(setId)` and drives `useGenderSortRound` through Start → Board → Result.
  - CHANGED shows a message with **Jugar otra vez**, which reloads the set; GONE and a 404 on load show a message with a link to `/juegos/el-o-la`.
  - **Siguiente**: the next set's id from `getGenderSortSets()` by `number + 1`, or the list after the last one.
  - A back link to `/juegos/el-o-la`.
  - When the hook's `signedOut` flag is set (a 401 from sort or reveal), replace the board with the `GamesSignInGate` invitation, with `?volver=` pointing back to this set, so the player returns to the start screen after signing in.
- [X] T025 [US1] Verify in the browser: quickstart.md "US1 — play" steps 1–10, "Timer", "Phone (375 px, touch)" and "Reduced motion" on the sample set. Use the network tab to confirm that no response before a sort or reveal contains an article (SC-005).

**Checkpoint**: The game is fully playable from its URL; MVP.

---

## Phase 4: User Story 2 - Find the game in the Juegos area (Priority: P2)

**Goal**: The game shows up in the Juegos catalog with its own icon and lists the sets as numbered cards.

**Independent Test**: quickstart.md "US2 — catalog", plus header icon → Juegos → ¿El o la? → card → start.

- [X] T026 [P] [US2] Create the icon `front-end/src/assets/games/gender-sort.svg`, matching the 96×96 rounded-square gradient style of `assets/games/letter-wheel.svg` with its own gradient: two small white boxes labelled "el" and "la" with a word card above them.
- [X] T027 [US2] Add the game to the catalog in `front-end/src/lib/games.ts`:
  - Widen `GameKey` with `"genderSort"`, `slug` with `"el-o-la"` and `kind` with `"GENDER_SORT"`.
  - Append `{slug: "el-o-la", kind: "GENDER_SORT", icon: genderSortIcon, nameKey: "games.genderSort.name", descriptionKey: "games.genderSort.description", howToKey: "games.genderSort.howTo"}`.
  - Update the header comment (specs 091–093). Check that `components/games/GameCard.tsx` links correctly for the new slug.
- [X] T028 [P] [US2] Create `front-end/src/components/games/GenderSortList.tsx`, modelled on `LetterWheelList.tsx`: numbered cards "Lista N", the topic when non-empty, "{{count}} palabras", each linking to `/juegos/el-o-la/{id}`; loading/error states; the `games.genderSort.empty` message when empty. Never a word or article.
- [X] T029 [US2] Create the route `front-end/src/routes/juegos_.el-o-la.tsx`, modelled on `juegos_.rueda-de-letras.tsx`: `noindex` head, `GamesSignInGate`, the game header (icon, name, how-to), `GenderSortList` fed by `getGenderSortSets()`, and a back link to `/juegos`.
- [X] T030 [US2] Verify in the browser, quickstart.md "US2 — catalog":
  - three games on `/juegos`; the cards
  - the signed-out invitation on `/juegos/el-o-la` and on a set URL, and returning after sign-in via `?volver=`
  - the empty message

  Confirm that `front-end/src/routes/robots[.]txt.ts`'s `Disallow: /juegos` covers the new paths.

**Checkpoint**: Players can find the game without knowing a URL.

---

## Phase 5: User Story 3 - Teacher manages word sets (Priority: P3)

**Goal**: The teacher creates (by typing or pasting), edits, reorders, deletes and tries word sets in the panel's **Juegos** tab, with row-by-row validation.

**Independent Test**: quickstart.md "US3 — teacher" steps 1–6.

### Back end for User Story 3

- [X] T031 [P] [US3] Create the admin DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `GenderSortWordDto(String id, String word, Article article, String hint, String note)`
  - `SaveGenderSortSetRequest(String topic, List<GenderSortWordDto> words)`
  - `MoveGenderSortSetRequest(@NotNull Integer position)`
  - `GenderSortAdminResponse(String id, int position, String topic, int wordCount, List<GenderSortWordDto> words, String updatedAt)`
- [X] T032 [US3] Create `back-end/src/main/java/com/kuky/backend/games/service/GenderSortAdminService.java` and `back-end/src/main/java/com/kuky/backend/games/controller/GenderSortAdminController.java` under `/api/v1/admin/games/gender-sort/sets`, mirroring `LetterWheelAdminService.java` / `LetterWheelAdminController.java`:
  - list, get, create (appended last, 201), update (200, bumps `updated_at`), `PUT /{id}/position` (1-based, clamped, returns the full list), delete (204, compact).
  - Every mutation runs in one transaction that first calls `lockOrder()`.
  - Normalization through `GenderSortRules.normalizeTopic`/`normalizeWords`.
- [X] T033 [US3] Extend `back-end/src/test/java/com/kuky/backend/games/GenderSortIntegrationTest.java` with the admin part:
  - `USER` → 403 on every admin endpoint
  - create normalizes ("Agua" → "agua") and assigns ids; update keeps the sent ids and makes an old `version` give 409 on sort
  - 9 words, a duplicate, or a 41-character hint → 422; a missing article → 400
  - move-to-position and its clamping; delete compacts positions; deleting makes start/sort give 404

### Front end for User Story 3

- [X] T034 [P] [US3] Add to `front-end/src/lib/genderSort.ts`:
  - Admin types and API calls: `getGenderSortSetsAdmin()`, `createGenderSortSet(body)`, `updateGenderSortSet(id, body)`, `moveGenderSortSet(id, position)`, `deleteGenderSortSet(id)`.
  - Pure `parsePastedWords(text): {rows: {word, article, hint}[], unrecognized: {line, text}[]}` (research R7): case-insensitive `^\s*(el|la)\s+(.+?)\s*$`, a trailing `(…)` → hint, empty lines skipped.
  - Pure `validateRows(rows)` returning per-row messages (word characters and length, the article chosen, hint/note length) and the pairs of duplicate rows by `duplicateKey`, plus a count error outside 10–60.
- [X] T035 [P] [US3] Add the Spanish strings under `admin.games.genderSort` in `front-end/src/i18n/locales/es.ts`:
  - section title "¿El o la?" and its description
  - Nueva lista, Editar, Eliminar (with confirm text), Probar, move up/down/to position
  - form labels: Tema, Palabra, el/la, Pista, Nota
  - paste box title and help ("Una palabra por línea: el mapa, la cometa (juguete)"), Añadir, "Líneas no reconocidas: …"
  - count "{{count}} palabras (entre 10 y 60)"
  - row error and duplicate messages, Guardar, Cancelar

  The teacher's panel stays Spanish: add `ro.ts` keys only where the existing `admin.games.letterWheel` has them.
- [X] T036 [P] [US3] Create `front-end/src/components/admin/games/GenderSortWordRow.tsx`: the word `Input` (max 30), an **el**/**la** two-button toggle (none chosen for a new row), the hint `Input` (max 40), the note `Input` or `Textarea` (max 150), a delete button, and the row's error messages under it (`aria-invalid`, `aria-describedby`).
- [X] T037 [P] [US3] Create `front-end/src/components/admin/games/GenderSortPasteBox.tsx`: a `Textarea` and **Añadir**, which calls `parsePastedWords`, hands the rows to the form, clears the recognized lines, and keeps and lists the unrecognized lines with their line numbers.
- [X] T038 [US3] Create `front-end/src/components/admin/games/GenderSortForm.tsx`, a create/edit `Dialog` modelled on `LetterWheelForm.tsx`:
  - The topic `Input` (max 60), `GenderSortPasteBox`, a scrollable list of `GenderSortWordRow`s with **Añadir palabra**, and the live count.
  - Live `validateRows`; **Guardar** is disabled while any check fails.
  - Server 422 messages are shown at the top. The word ids are kept when editing.
- [X] T039 [US3] Create `front-end/src/components/admin/games/GenderSortAdmin.tsx`, modelled on `LetterWheelAdmin.tsx`:
  - The list ("Lista N", topic, word count) with ↑/↓, move-to-position, **Editar** (opens `GenderSortForm`), **Eliminar** (`AlertDialog` confirm) and **Probar** (link to `/juegos/el-o-la/{id}`), plus **Nueva lista**.
  - Render it in `front-end/src/components/admin/games/GamesTab.tsx` after `<LetterWheelAdmin />`.
- [X] T040 [US3] Verify in the browser: quickstart.md "US3 — teacher" steps 1–6, including the paste example, duplicate flagging, the version conflict in a second tab and the deleted-set message.

**Checkpoint**: The teacher can produce teaching material without help.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T041 [P] Update `CLAUDE.md`:
  - Extend the **Games** note with "¿El o la?" (spec 093, `V69__gender_sort_sets.sql`): JSONB words with ids, 10–60 words, lower-case words, the `duplicateKey` (word + hint, folded), per-sort stateless judging plus `reveal` (the article never before a sort or the end), shuffle/timer/review round client-only, the order lock, and the dev-only sample set in `games_seed.sql`.
  - Add the `/juegos/el-o-la` and `/juegos/el-o-la/{id}` rows to "Current pages", and mention the "¿El o la?" section in the `/panel` Juegos tab description.
- [X] T042 Run `cd front-end && npm run lint && npm run format` and `npm run build`; fix issues in the new files.
- [X] T043 Run `cd back-end && ./gradlew build`. `GenderSortRulesTest`, `GameTextTest`, `GuessWordRulesTest` and `LetterWheelRulesTest` must pass locally; the integration tests run in CI.
- [X] T044 Final pass on the whole of quickstart.md in the browser, at desktop width and at 375 px with touch emulation, signed in as a USER and as the teacher.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies. T004 needs T003.
- **Foundational (Phase 2)**: needs Setup. T007 needs T006; T009 needs T006; T008 needs T007.
- **US1 (Phase 3)**: needs Foundational. It is the MVP.
- **US2 (Phase 4)**: needs Foundational and the player API (T013). The list route is useful only once US1's play route exists, but it can be built in parallel with US1's front end.
- **US3 (Phase 5)**: needs Foundational. Its back end is independent of US1; **Probar** links to the US1 route.
- **Polish (Phase 6)**: after the stories you ship.

### Within Each Story

- DTOs → service → controller → integration test.
- Strings and lib → hook → components → route → browser verification.

### Parallel Opportunities

- Phase 1: T002 and T003 alongside T001.
- Phase 2: T005, T006 and T010 together; T008 as soon as T007 exists.
- US1: T011 and T014 alongside the front-end T015, T017–T021 and T023 (all different files); T016 before T022/T024.
- US2: T026 and T028 alongside T027.
- US3: T031 alongside T034–T037; the back end (T032, T033) and the front end (T036–T039) in parallel.

---

## Parallel Example: User Story 1

```text
Task: "T011 [US1] Player DTOs in back-end/.../games/dto/"
Task: "T015 [US1] games.genderSort strings in front-end/src/i18n/locales/es.ts, ro.ts"
Task: "T017 [US1] GenderSortStart.tsx"
Task: "T018 [US1] FlyingWord.tsx"
Task: "T019 [US1] ArticleDropBox.tsx"
Task: "T020 [US1] MistakeReveal.tsx"
Task: "T021 [US1] GenderSortStatus.tsx"
Task: "T023 [US1] GenderSortResult.tsx"
```

## Parallel Example: User Story 3

```text
Task: "T031 [US3] Admin DTOs"
Task: "T034 [US3] Admin API, parsePastedWords, validateRows in lib/genderSort.ts"
Task: "T036 [US3] GenderSortWordRow.tsx"
Task: "T037 [US3] GenderSortPasteBox.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2.
2. Phase 3 (US1). Play the seeded sample set at `/juegos/el-o-la/{id}`.
3. **Stop and validate**: quickstart.md US1, Timer, Phone and Reduced motion.

### Incremental Delivery

1. US1 → the game can be played by URL (demo with the dev seed).
2. US2 → players can find it in Juegos.
3. US3 → the teacher creates real word sets (production starts empty, so ship US3 before announcing the game).

### Notes

- Keep `GenderSortRules` and `lib/genderSort.ts` limits and `duplicateKey` identical.
- Never add an article or note to the list or start responses.
- Nothing about rounds is stored; do not add tables or endpoints for scores.
