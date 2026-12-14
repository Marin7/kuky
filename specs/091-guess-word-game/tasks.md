---
description: "Task list for 091 — Games section and \"Adivina la palabra\""
---

# Tasks: Games section and "Adivina la palabra"

**Input**: Design documents from `specs/091-guess-word-game/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R10), data-model.md, contracts/api.md, quickstart.md

**Tests**: Included. The plan calls for a pure unit test (`GuessWordRulesTest`, which runs locally) and an integration test (`GuessWordIntegrationTest`, which runs in CI against Postgres and is skipped locally), following the repo's convention for every back-end feature.

**Organization**: Tasks are grouped by user story: US1 Play (P1), US2 Find the games (P2), US3 Teacher manages words (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US3 from spec.md

## Path Conventions

- Back-end package: `back-end/src/main/java/com/kuky/backend/games/`
- Back-end tests: `back-end/src/test/java/com/kuky/backend/games/`
- Front end: `front-end/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the table, the dev-only sample data, and the exception types every story uses.

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V67__guess_word_words.sql`: table `guess_word_words` (`id UUID PK DEFAULT gen_random_uuid()`, `word TEXT NOT NULL CHECK (char_length(word) BETWEEN 2 AND 30)`, `description TEXT NOT NULL CHECK (char_length(description) BETWEEN 1 AND 300)`, `display_order INT NOT NULL`, `created_at`/`updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`), constraint `guess_word_words_word_unique UNIQUE (word)`, non-unique index on `display_order`. Insert **no rows**; add a header comment that the live site starts empty (FR-020, data-model.md).
- [X] T002 [P] Create the dev-only seed `back-end/src/main/resources/db/dev/games_seed.sql`, **not** a Flyway migration. Copy the header style of `db/dev/units_seed.sql` (run-with-psql instructions, safe to re-run). Insert MARIPOSA ("Insecto con alas grandes y de colores que antes fue una oruga."), CANCIÓN ("Música con letra que se canta."), PINGÜINO ("Ave que no vuela, nada muy bien y vive en lugares fríos.") and ARCO IRIS ("Arco de colores que aparece en el cielo cuando llueve y sale el sol.") at `display_order` 0–3, only `WHERE NOT EXISTS (SELECT 1 FROM guess_word_words)` (research R8).
- [X] T003 [P] Create `GuessWordNotFoundException` (error `GUESS_WORD_NOT_FOUND`) in `back-end/src/main/java/com/kuky/backend/games/exception/GuessWordNotFoundException.java` `DuplicateGuessWordException` (error `DUPLICATE_GUESS_WORD`) in `back-end/src/main/java/com/kuky/backend/games/exception/DuplicateGuessWordException.java` and `GuessWordChangedException` (error `GUESS_WORD_CHANGED`) in `back-end/src/main/java/com/kuky/backend/games/exception/GuessWordChangedException.java`, modelled on `units/exception/UnitNotFoundException.java` and `DuplicateUnitTitleException.java`.
- [X] T004 Map the three exceptions in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java`: `GUESS_WORD_NOT_FOUND` → 404, `DUPLICATE_GUESS_WORD` → 409 and `GUESS_WORD_CHANGED` → 409, in the `{"error","message"}` shape (contracts/api.md).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The pure rules class, the model, the repository, access rules and the shared front-end pieces (API module, catalog, sign-in gate, strings) that all three stories build on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 [P] Create enum `GameKind { GUESS_WORD("guess-word") }` with a `slug()` accessor in `back-end/src/main/java/com/kuky/backend/games/model/GameKind.java` (research R7).
- [X] T006 [P] Create record `GuessWord(UUID id, String word, String description, int displayOrder, OffsetDateTime createdAt, OffsetDateTime updatedAt)` in `back-end/src/main/java/com/kuky/backend/games/model/GuessWord.java`.
- [X] T007 Create the **pure** final class `back-end/src/main/java/com/kuky/backend/games/service/GuessWordRules.java` (no Spring, no I/O; research R2/R3, data-model.md):
  - Constants: `MAX_LIVES = 6`, `WORD_MIN = 2`, `WORD_MAX = 30`, `MIN_LETTERS = 2`, `DESCRIPTION_MAX = 300`, `ANSWER_MAX = 60`, `MAX_MOVES = 60`, `ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"`.
  - `normalizeWord(String)`: trim, collapse whitespace, check allowed characters (letters incl. ÑÁÉÍÓÚÜ in either case, space, hyphen), length 2–30, ≥ 2 letters, no leading/trailing hyphen, no two separators in a row, then upper-case with `Locale.ROOT`. Throws `IllegalArgumentException` whose Spanish message names the offending characters (→ 422 `VALIDATION_ERROR`).
  - `normalizeDescription(String)`: trim, control characters to spaces, collapse whitespace, 1–300 characters, else `IllegalArgumentException`.
  - `fold(char)`: explicit map Á/É/Í/Ó/Ú/Ü → A/E/I/O/U/U, everything else unchanged; **never** Unicode decomposition, so Ñ is kept.
  - `letterCount(String word)`
  - `tiles(String word, boolean[] revealed, boolean ended)` → list of `{kind LETTER|SPACE|HYPHEN, char}`
  - `play(String word, List<Move> moves)` → `RoundState`, implementing exactly the replay pseudo-code in data-model.md: repeats ignored, wrong letter −1 life, Resolver compared on folded normalized text (right → `WON`, new wrong answer −1 life, a repeated wrong answer is ignored), moves after the end ignored, `found` mask only when ended, `word` only when ended, and a `lastMove` outcome.
  - Validate moves: exactly one of `letter`/`word`; a letter is one character that folds into `ALPHABET` (case-insensitive); a word is 1–60 characters of letters, spaces and hyphens; ≤ 60 moves. Otherwise `IllegalArgumentException`.
  - Define `Move` and `RoundState` as nested records, or as small records in `games/service/`.
- [X] T008 [P] Write `back-end/src/test/java/com/kuky/backend/games/GuessWordRulesTest.java` (JUnit 5, pure) covering every case listed in quickstart.md "Automated checks":
  - normalization (lower → upper with Ñ/Ü, whitespace collapse, rejecting `hola!` and naming `!`, `a`, `A--B`, `-AB`, 31 characters)
  - folding (A reveals Á, U reveals Ú and Ü, N does not reveal Ñ and vice versa)
  - a repeated letter costs nothing
  - 6 wrong letters → `LOST` with the full word and `found` mask
  - the last letter → `WON`
  - Resolver right with lower case and without accents ("cancion" for CANCIÓN) → `WON`
  - Resolver wrong → −1 life, the same wrong answer again → free
  - a wrong Resolver on the last life → `LOST`
  - moves after the end ignored
  - `word` is null and every unrevealed `char` is null while `PLAYING`
  - ARCO IRIS tiles have a SPACE that is never guessable
  - invalid moves throw
- [X] T009 Create `GuessWordRepository` (`NamedParameterJdbcTemplate`) in `back-end/src/main/java/com/kuky/backend/games/repository/GuessWordRepository.java` with:
  - `lockOrder()`: `SELECT pg_advisory_xact_lock(hashtextextended('guess-word-order', 0))`
  - `findAllOrdered()`, `findById(UUID)`, `count()`
  - `insert(word, description, displayOrder)` returning the row
  - `update(id, word, description)`, which sets `updated_at = now()`
  - `shiftRange(from, to, delta)`, `setOrder(id, order)`
  - `delete(id)` returning the old order, and `compactAfter(order)`
  - `DuplicateKeyException` on `guess_word_words_word_unique` is translated to `DuplicateGuessWordException` in the service, not here.
- [X] T010 Add `.requestMatchers("/api/v1/games/**").authenticated()` in `back-end/src/main/java/com/kuky/backend/config/SecurityConfig.java`, next to `/api/v1/me/**` and **after** every `permitAll()` line, with a comment that games are signed-in only (FR-003, research R6). Admin endpoints are already covered by `/api/v1/admin/**`.
- [X] T011 [P] Create `front-end/src/lib/guessWord.ts`:
  - Types: `GuessWordListItem`, `GuessWordStart`, `Tile`, `Move`, `RoundState`, `GuessWordAdmin`, `ApiError`.
  - API calls with `credentials: "include"` that throw `{status, ...ApiError}` on failure (so callers can tell 401 and 404 apart): `getGuessWords()`, `startGuessWord(id)`, `playGuessWord(id, moves)`. The admin calls are added in US3.
  - The teacher-form mirror of the rules: `GUESS_WORD_MIN/MAX`, `GUESS_WORD_MIN_LETTERS`, `GUESS_WORD_DESCRIPTION_MAX`, `SOLVE_ANSWER_MAX`, `MAX_LIVES`, `ALPHABET`, `normalizeGuessWord` (returns `{value} | {error, badChars}`), `isValidSolveAnswer`, `letterCount`.
  - A comment saying it must stay identical to `GuessWordRules.java`.
- [X] T012 [P] Create the static game catalog `front-end/src/lib/games.ts`: `GAMES = [{ slug: "adivina-la-palabra", kind: "GUESS_WORD", icon: guessWordIcon, nameKey: "games.guessWord.name", descriptionKey: "games.guessWord.description", howToKey: "games.guessWord.howTo" }]` and the games-area icon export (research R7). Icons are imported as `import url from "@/assets/..."`.
- [X] T013 [P] Create the icons `front-end/src/assets/games/games.svg` (games area) and `front-end/src/assets/games/guess-word.svg` (game card). Use the same 96×96 rounded-square gradient style as `front-end/src/assets/courses/b2.svg` (`role="img"`, `aria-label`): a teal→green gradient with a white puzzle-piece glyph for the area, and letter tiles with a "?" for the game (research R10).
- [X] T014 [P] Add every `games.*` string (Spanish) to `front-end/src/i18n/locales/es.ts` and the Romanian equivalents to `front-end/src/i18n/locales/ro.ts`. Keep the game name "Adivina la palabra" and the words in Spanish in both (FR-024). Keys:
  - area: `games.menuTitle`, `games.iconLabel` ("Juegos"), `games.pageTitle`, `games.pageIntro`
  - sign-in gate: `games.signIn.title`, `games.signIn.body`, `games.signIn.cta`
  - catalog: `games.guessWord.name`, `games.guessWord.description`, `games.guessWord.howTo`
  - list: `games.guessWord.random`, `games.guessWord.cardTitle` ("Palabra {{n}}"), `games.guessWord.letters` ("{{count}} letras"), `games.guessWord.empty`
  - board: `games.guessWord.clue`, `games.guessWord.lives`, `games.guessWord.key` ("Letra {{letter}}"), `games.guessWord.solve`, `games.guessWord.solvePlaceholder`, `games.guessWord.check`, `games.guessWord.cancel`, `games.guessWord.alreadyTried`, `games.guessWord.invalidAnswer`
  - announcements: `games.guessWord.announce.hit`, `.miss`, `.wrongWord`, `.won`, `.lost`
  - result: `games.guessWord.won`, `games.guessWord.lost`, `games.guessWord.playAgain`, `games.guessWord.next`, `games.guessWord.backToList`, `games.guessWord.gone`, `games.guessWord.changed` ("Esta palabra ha cambiado")
  - The admin strings `admin.tabs.games` and `admin.games.*` are added in US3.
- [X] T015 Create `front-end/src/components/games/GamesSignInGate.tsx`. It wraps children and uses `useSignedIn` (`lib/useSignedIn.ts`): render nothing while `"unknown"`, the children when `"signedIn"`, and when `"signedOut"` a centered card with the `games.signIn.*` texts and a button linking to `/cuenta` with `search={{ volver: <current pathname + search> }}`. It also takes a `forceSignedOut` prop that the board sets on a 401 (FR-003, research R6).
- [X] T016 Add an optional `volver` search param to `front-end/src/routes/cuenta.tsx` (`searchSchema`), accepted only when it is a same-site path (starts with a single `/`, not `//`; reuse or mirror `isSafeHref`'s path rule from `lib/pageBlocks.ts`). After a successful login or registration that signs the user in, `navigate({ to: volver })` instead of staying on the account page. With no or an invalid `volver`, nothing changes.

**Checkpoint**: The rules are unit-tested, the table exists, `/api/v1/games/**` requires a session, and the gate and strings are ready.

---

## Phase 3: User Story 1 - Play "Adivina la palabra" (Priority: P1) 🎯 MVP

**Goal**: A signed-in visitor opens a word, sees the clue, tiles, 6 hearts and the Spanish keyboard, guesses letters (on screen or physical keyboard) or uses **Resolver**, and wins or loses. The word is never sent before the end.

**Independent Test**: After running the dev seed, sign in, open `/juegos/adivina-la-palabra/{MARIPOSA id}` and run quickstart.md "US1" steps 1–10.

### Tests for User Story 1

- [X] T017 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/games/GuessWordIntegrationTest.java` extending `AbstractIntegrationTest` (see `units/UnitIntegrationTest.java` for setup and helpers). Insert words directly with SQL. Player-endpoint cases:
  - 401 when signed out for `GET /words/{id}` and `POST /words/{id}/play`
  - `GET /words/{id}` returns the description, `maxLives` 6, the tile layout with all `char` null, and **no** `word` field
  - `play` with `[]` returns `PLAYING` and 6 lives
  - `play` with a hit and a miss returns the right tiles, `tried` and `livesLeft`, and the response JSON never contains the word string while `PLAYING`
  - `play` with a correct `{word}` → `WON` with `word` and `found`
  - six misses → `LOST` with `word`
  - an invalid move → 422 `VALIDATION_ERROR`; 61 moves → 422
  - an unknown or malformed id → 404 `GUESS_WORD_NOT_FOUND`
  - `play` with an outdated `version` (edit the word directly with SQL between start and play) → 409 `GUESS_WORD_CHANGED`; a missing `version` → 400

### Implementation for User Story 1

- [X] T018 [P] [US1] Create the DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `TileDto {kind, char}` (`char` serialized as a string or null)
  - `GuessWordStartResponse {id, number, total, description, tiles, maxLives, version}`
  - `MoveDto {letter, word}`
  - `PlayRequest {@NotBlank String version, @NotNull List<MoveDto> moves}`
  - `TriedLetterDto {letter, correct}`
  - `LastMoveDto {type, letter, occurrences, correct}` (`@JsonInclude(NON_NULL)`)
  - `RoundStateResponse {status, tiles, found, word, tried, wrongWords, livesLeft, maxLives, lastMove}` (`@JsonInclude(NON_NULL)`, so `word`/`found` are **absent** while playing)
- [X] T019 [US1] Create `GuessWordService` in `back-end/src/main/java/com/kuky/backend/games/service/GuessWordService.java`:
  - `start(String id)` parses the UUID leniently (malformed → `GuessWordNotFoundException`), loads the word and builds the start response with the number and total from the ordered list.
  - `start` sets `version` to the word's `updated_at` as a full-precision ISO-8601 string.
  - `play(String id, PlayRequest)` first compares `req.version()` with that string and throws `GuessWordChangedException` when they differ, then maps the DTOs to `GuessWordRules.Move`, calls `GuessWordRules.play` and maps the result to `RoundStateResponse`.
  - Read-only, with nothing written (FR-014).
- [X] T020 [US1] Create `GuessWordController` (`@RequestMapping("/api/v1/games/guess-word")`) in `back-end/src/main/java/com/kuky/backend/games/controller/GuessWordController.java` with `GET /words/{id}` and `POST /words/{id}/play` (`@Valid @RequestBody PlayRequest`). Use `String` path variables so a malformed id gives 404, not 400 (contracts/api.md).
- [X] T021 [US1] Create the round hook `front-end/src/lib/useGuessWordRound.ts`:
  - Loads `startGuessWord(id)`, then keeps `moves[]` and the latest `RoundState`.
  - `guessLetter(L)`: upper-case and fold the letter, ignore it locally if already tried or the round is over, otherwise append it and call `playGuessWord`.
  - `solve(text)`: local `isValidSolveAnswer` first, ignore a repeat of a known wrong answer, otherwise append it and call.
  - Requests are **serialized**: one in flight, others queued.
  - Stores `version` from the start response and sends it with every `play`.
  - Exposes `announcement` text built from `lastMove` and the `games.guessWord.announce.*` keys, `restart()` (clears moves and re-fetches the start response), and `error: "signedOut" | "gone" | "changed" | "network" | null` (401 → `signedOut`, 404 → `gone`, 409 `GUESS_WORD_CHANGED` → `changed`).
  - Client-only code runs inside effects and handlers (SSR rule).
- [X] T022 [P] [US1] Create `front-end/src/components/games/LivesHearts.tsx`: 6 heart icons (lucide `Heart`), filled for lives left and grey outline for lost ones, with a short shake on the newest lost heart (`motion-safe:` only) and an accessible label "Vidas: N de 6".
- [X] T023 [P] [US1] Create `front-end/src/components/games/ClueCard.tsx`: a soft-tinted rounded panel with a lucide `Lightbulb` icon, the `games.guessWord.clue` label and the description. Long text wraps (edge case).
- [X] T024 [P] [US1] Create `front-end/src/components/games/WordTiles.tsx`:
  - Renders `tiles`: a LETTER is a rounded square with a bottom border while empty and a flip-in when filled (`motion-safe:`); SPACE is a gap that also allows wrapping between words; HYPHEN shows "-".
  - When ended, tiles with `found[i] === false` get a distinct "completed for you" colour.
  - Tile size uses `clamp()` so a 15-letter word fits 375 px (SC-005).
  - `aria-label` on the row reads the pattern, e.g. "M _ _ _ _ _ _ A".
- [X] T025 [P] [US1] Create `front-end/src/components/games/LetterKeyboard.tsx`:
  - Three rows, `QWERTYUIOP` / `ASDFGHJKLÑ` / `ZXCVBNM`.
  - Each key is a `<button>` with `aria-label` from `games.guessWord.key`, disabled when tried or the round is over; correct keys are green with a check, wrong keys muted red with a cross.
  - A `keydown` listener on `window` (in `useEffect`) accepts letters including Ñ and accented vowels (folded), ignores other keys, ignores events from inputs and textareas (so typing in Resolver doesn't count) and ignores modifier combinations.
- [X] T026 [P] [US1] Create `front-end/src/components/games/SolveForm.tsx`:
  - Collapsed, it shows the **Resolver** button. Open, it shows an `Input` with **Comprobar** / **Cancelar**; Enter submits and Escape cancels.
  - Validation errors (`games.guessWord.invalidAnswer`) and "Ya probado" messages appear inline.
  - Lists `wrongWords` under the input.
  - Disabled when the round is over.
- [X] T027 [P] [US1] Create `front-end/src/components/games/RoundResult.tsx`: a won ("¡Muy bien!") or lost ("¡Casi!") banner with the full word, plus **Jugar otra vez** (`onRestart`). It also accepts optional `nextAction` (label + onClick), which US2 wires to **Siguiente** / **Volver a la lista**.
- [X] T028 [US1] Create `front-end/src/components/games/GuessWordBoard.tsx`:
  - Uses `useGuessWordRound(wordId)` and lays out a site-style `Card`, top to bottom: header line ("Adivina la palabra · Palabra N" + `LivesHearts`), `ClueCard`, `WordTiles`, then `LetterKeyboard` + `SolveForm` while playing or `RoundResult` when ended (research R10).
  - Adds an `aria-live="polite"` region for `announcement` (FR-023).
  - Shows a loading skeleton while starting.
  - `error === "gone"` shows `games.guessWord.gone` with a link to the list; `error === "changed"` shows `games.guessWord.changed` with **Jugar otra vez** (`restart`); `error === "signedOut"` renders `GamesSignInGate forceSignedOut`.
  - Accepts an optional `nextAction` prop passed through to `RoundResult`.
- [X] T029 [US1] Create the route `front-end/src/routes/juegos_.adivina-la-palabra_.$wordId.tsx` (the trailing `_` keeps it from being nested under the list route, as with `cursos_.$courseId.tsx`):
  - `head` with a title and `{ name: "robots", content: "noindex, nofollow" }` (like `routes/examenes.tsx`).
  - `validateSearch` with optional `modo: "lista" | "azar"`, defaulting to `lista`.
  - Renders `<GamesSignInGate><GuessWordBoard wordId=… /></GamesSignInGate>` in a centered `max-w-2xl` column with a back link to `/juegos/adivina-la-palabra`.
  - Let TanStack Router regenerate `routeTree.gen.ts`; never edit it by hand.
- [X] T030 [US1] Verify US1 in the browser per quickstart.md "US1" steps 1–11 (step 11: word edited mid-round) (seed applied, signed in): win, lose, Resolver right, wrong and repeated, accents, Ñ, Ü, the space in ARCO IRIS, no word in the Network tab while playing, 375 px width, reduced motion. Take a screenshot of the board.

**Checkpoint**: The game is fully playable and verifiable on its own, by URL, with the dummy words.

---

## Phase 4: User Story 2 - Find the games next to the courses (Priority: P2)

**Goal**: A games icon after B2 (desktop strip) and a "Juegos" entry in the mobile menu lead to `/juegos`. From there "Adivina la palabra" opens a list with **Palabra al azar** and numbered cards, and **Siguiente** continues after each round. Signed-out visitors get the invitation.

**Independent Test**: quickstart.md "US2" steps 1–6.

### Tests for User Story 2

- [X] T031 [P] [US2] Extend `back-end/src/test/java/com/kuky/backend/games/GuessWordIntegrationTest.java` for `GET /api/v1/games/guess-word/words`: 401 when signed out; an empty table → `[]`; with words, the items are in `display_order` with `number` 1..n and the right `letterCount` (ARCO IRIS → 8), and the JSON contains neither the word nor the description.

### Implementation for User Story 2

- [X] T032 [P] [US2] Create the DTO `GuessWordListItem {UUID id, int number, int letterCount}` in `back-end/src/main/java/com/kuky/backend/games/dto/GuessWordListItem.java`.
- [X] T033 [US2] Add `list()` to `back-end/src/main/java/com/kuky/backend/games/service/GuessWordService.java` (ordered, `letterCount` via `GuessWordRules.letterCount`) and `GET /words` to `back-end/src/main/java/com/kuky/backend/games/controller/GuessWordController.java`.
- [X] T034 [P] [US2] Create `front-end/src/components/games/GamesHeaderLink.tsx`: a `Link` to `/juegos` with the `games.svg` icon at `h-8 w-8`, `title`/`aria-label` `games.iconLabel`, inside a wrapper with its own `border-l border-border/60 pl-3`, `hidden lg:flex` like `CourseHeaderStrip`, so it reads as a separate section and not a fifth course (FR-002).
- [X] T035 [US2] Edit `front-end/src/components/SiteHeader.tsx`:
  - Render `<GamesHeaderLink />` right after `<CourseHeaderStrip courses={courses} />`; it shows even when no courses have loaded.
  - In the mobile `Sheet` menu, add a section after the courses block with the `games.menuTitle` heading and one `Link` to `/juegos` that closes the menu (`setOpen(false)`), styled like the course links.
- [X] T036 [P] [US2] Create `front-end/src/components/games/GameCard.tsx`: a card linking to `/juegos/{slug}` with the game icon, name, one-sentence description and a short "Cómo se juega" summary from the catalog keys (FR-004).
- [X] T037 [US2] Create the route `front-end/src/routes/juegos.tsx`: a noindex `head`, the page title and intro, and the `GAMES` from `lib/games.ts` rendered as `GameCard`s, all inside `GamesSignInGate`.
- [X] T038 [P] [US2] Create `front-end/src/components/games/GuessWordList.tsx`:
  - Takes `words: GuessWordListItem[]` and renders a prominent **Palabra al azar** button (primary, large, with lucide `Shuffle`) above a responsive grid of numbered cards ("Palabra N" · "{count} letras").
  - The cards link to `/juegos/adivina-la-palabra/$wordId` with `search={{ modo: "lista" }}`; random navigates with `modo: "azar"`.
  - With no words, show `games.guessWord.empty` and no random button.
  - Export a pure helper `pickRandomWordId(words, excludeId?)` that never returns `excludeId` when there are ≥ 2 words (FR-011, FR-019, research R4).
- [X] T039 [US2] Create the route `front-end/src/routes/juegos_.adivina-la-palabra.tsx`: a noindex `head`, the game name, how-to-play and a back link to `/juegos`; inside `GamesSignInGate`, it loads `getGuessWords()` in `useEffect` and renders `GuessWordList`, with loading and error states.
- [X] T040 [US2] Wire **Siguiente** in `front-end/src/routes/juegos_.adivina-la-palabra_.$wordId.tsx`: load `getGuessWords()` and pass `GuessWordBoard` a `nextAction`.
  - `modo=lista`: the next word in list order, or **Volver a la lista** after the last one.
  - `modo=azar`: `pickRandomWordId(words, wordId)`, keeping `modo=azar`.
  - Key the board by `wordId` so a new word starts a fresh round.
- [X] T041 [P] [US2] Add `"Disallow: /juegos"` to `front-end/src/routes/robots[.]txt.ts`, and make sure no `/juegos` URL is added to `front-end/src/routes/sitemap[.]xml.ts` (the pages are signed-in only).
- [X] T042 [US2] Verify US2 in the browser per quickstart.md "US2" steps 1–6: header icon after B2 at desktop width, the mobile menu entry, the catalog, list and random, **Siguiente** in both modes, the signed-out invitation on all three routes and the return after sign-in through `?volver=`, and the empty list. Take screenshots of the header and the list.

**Checkpoint**: The games are discoverable and navigable; US1 still works when opened from the list.

---

## Phase 5: User Story 3 - Teacher creates their own words (Priority: P3)

**Goal**: The teacher manages "Adivina la palabra" words in a **Juegos** panel tab: create, edit, delete, ↑/↓, move to any position, and play.

**Independent Test**: quickstart.md "US3" steps 1–7.

### Tests for User Story 3

- [X] T043 [P] [US3] Extend `back-end/src/test/java/com/kuky/backend/games/GuessWordIntegrationTest.java` for the admin endpoints:
  - 403 for a USER/STUDENT and 401 when signed out
  - create normalizes (`canción` → `CANCIÓN`) and appends last
  - a duplicate (`Canción`) → 409 `DUPLICATE_GUESS_WORD`
  - `hola!` → 422 with `!` in the message; a blank description → 400
  - edit keeps the position, and editing to an existing word → 409
  - `PUT …/position`: moving to 1, to the middle, to the end, to 0 and to 999 (clamped), and to the same place (no-op), each returning the whole list with contiguous positions
  - delete → 204 and the later positions compact
  - an unknown id → 404

### Implementation for User Story 3

- [X] T044 [P] [US3] Create the DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `SaveGuessWordRequest {@NotBlank @Size(max = 60) String word, @NotBlank @Size(max = 300) String description}` with Spanish messages (the raw word is longer before normalization)
  - `MoveGuessWordRequest {@NotNull Integer position}`
  - `GuessWordAdminResponse {UUID id, int position, String word, String description, int letterCount, OffsetDateTime updatedAt}`
- [X] T045 [US3] Create `GuessWordAdminService` (`@Transactional`) in `back-end/src/main/java/com/kuky/backend/games/service/GuessWordAdminService.java`. Every mutation calls `repository.lockOrder()` first.
  - `list()`
  - `create(req)`: normalize via `GuessWordRules`, insert at `count()`; catch `DuplicateKeyException` → `DuplicateGuessWordException`.
  - `update(id, req)`: same normalization and duplicate mapping.
  - `move(id, position)`: clamp to `1..n` and apply the shift algorithm from data-model.md "Ordering"; returns the full list.
  - `delete(id)`: delete, then compact.
  - An unknown id → `GuessWordNotFoundException`.
- [X] T046 [US3] Create `GuessWordAdminController` (`@RequestMapping("/api/v1/admin/games/guess-word/words")`) in `back-end/src/main/java/com/kuky/backend/games/controller/GuessWordAdminController.java` with `GET`, `POST` (201), `PUT /{id}`, `PUT /{id}/position` and `DELETE /{id}` (204), per contracts/api.md.
- [X] T047 [P] [US3] Add the admin API calls to `front-end/src/lib/guessWord.ts`: `adminListGuessWords()`, `adminCreateGuessWord(body)`, `adminUpdateGuessWord(id, body)`, `adminMoveGuessWord(id, position)` (returns the list) and `adminDeleteGuessWord(id)`.
- [X] T048 [P] [US3] Add the admin strings to `front-end/src/i18n/locales/es.ts` and `ro.ts`: `admin.tabs.games` ("Juegos") and `admin.games.*` (game picker title, add word, word, description, letters count, position, move to, move up/down, play, edit, delete, confirm-delete title and body, saved, duplicate, invalid characters "No se permiten: {{chars}}", empty state). The panel stays Spanish like the rest of `/panel`.
- [X] T049 [P] [US3] Create `front-end/src/components/admin/games/GuessWordForm.tsx`: a Shadcn `Dialog` for create and edit, with a word `Input` that shows its live normalized capitals and letter count, and a description `Textarea` with a 0/300 counter.
  - Client validation with `normalizeGuessWord` names the bad characters; the server's 409 and 422 messages are shown inline.
  - The entered text is kept on failure.
  - Calls `onSaved(word)`.
- [X] T050 [US3] Create `front-end/src/components/admin/games/GuessWordAdmin.tsx`:
  - Loads `adminListGuessWords()` and renders a table of position, word, description (truncated with a tooltip), letter count and actions: ↑ / ↓ (`adminMoveGuessWord(id, position ∓ 1)`), a small number `Input` + **Mover** button (move to position N, research R5), **Jugar** (opens `/juegos/adivina-la-palabra/$wordId?modo=lista` in a new tab, FR-021), **Editar** (`GuessWordForm`), and **Eliminar** with an `AlertDialog` confirmation.
  - An **Añadir palabra** button at the top.
  - Moves replace the list with the server response; errors show a toast or inline message.
  - Empty state when there are no words.
- [X] T051 [US3] Create `front-end/src/components/admin/games/GamesTab.tsx`, a header listing the one game ("Adivina la palabra" with its icon) and rendering `GuessWordAdmin` below it. Add the **Juegos** tab (`value="games"`, `t("admin.tabs.games")`) after **Exámenes** in `front-end/src/components/admin/AdminPanel.tsx`, with a matching `TabsContent`.
- [X] T052 [US3] Verify US3 in the browser per quickstart.md "US3" steps 1–7 as the teacher: CRUD, the duplicate, invalid characters, the description change seen in a new round, move to position 1 and ↑/↓, Jugar, and delete with compaction, plus the optional 500-word check (SC-007). Take a screenshot of the tab.

**Checkpoint**: All three stories work independently and together.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T053 [P] Add a **Games** bullet to the "Key implementation notes › Back-end" section of `CLAUDE.md` and rows for `/juegos`, `/juegos/adivina-la-palabra`, `/juegos/adivina-la-palabra/{id}` to its "Current pages" table, plus the panel's **Juegos** tab. The bullet covers the `games` package, the rules in `GuessWordRules` mirrored by `lib/guessWord.ts`, the stateless replay where the word is only sent once ended, the signed-in-only access, move-to-position under the advisory lock, no cap, and the dev-only `games_seed.sql`.
- [X] T054 [P] Add `GUESS_WORD_NOT_FOUND` (404), `DUPLICATE_GUESS_WORD` (409) and `GUESS_WORD_CHANGED` (409) wherever the project lists its error codes (the `contracts/api.md` referenced by `CLAUDE.md` "Error responses"; check with `grep -rn "UNIT_HAS_LESSONS" --include=*.md`).
- [X] T055 Run `cd front-end && npm run lint && npm run format && npm run build` and `cd back-end && ./gradlew test --tests '*GuessWordRulesTest*' && ./gradlew build`; fix any issues.
- [X] T056 Do a final run of the whole quickstart.md in the browser (US1–US3 back to back), including the mobile width and the signed-out pass, and confirm the dev seed is not referenced by any Flyway location.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies. T004 depends on T003.
- **Foundational (Phase 2)**: depends on Setup. T007 (rules) blocks T008 and every service; T009 depends on T001/T006; T015 depends on T014; T016 is independent.
- **US1 (Phase 3)**: depends on Foundational.
- **US2 (Phase 4)**: depends on Foundational. T040 needs US1's route (T029) and board (T028); everything else in US2 is independent of US1.
- **US3 (Phase 5)**: depends on Foundational only. Its **Jugar** link opens US1's route, but it can be built and API-tested without it.
- **Polish (Phase 6)**: after the desired stories.

### Within each story

Tests (written to fail first) → DTOs → service → controller → front-end lib → components → route → browser verification.

### Parallel Opportunities

- Setup: T002 and T003 in parallel with T001.
- Foundational: T005, T006, T008 (after T007), T011, T012, T013 and T014 are all different files.
- US1: T017 and T018 together; then T022–T027 (six independent components) in parallel once T021 exists.
- US2: T031, T032, T034, T036, T038 and T041 in parallel.
- US3: T043, T044, T047, T048 and T049 in parallel.
- US2 and US3 can proceed in parallel after Foundational. They only share `GuessWordIntegrationTest.java` and `lib/guessWord.ts` (edit those in sequence).

---

## Parallel Example: User Story 1

```text
Task: "T022 LivesHearts in front-end/src/components/games/LivesHearts.tsx"
Task: "T023 ClueCard in front-end/src/components/games/ClueCard.tsx"
Task: "T024 WordTiles in front-end/src/components/games/WordTiles.tsx"
Task: "T025 LetterKeyboard in front-end/src/components/games/LetterKeyboard.tsx"
Task: "T026 SolveForm in front-end/src/components/games/SolveForm.tsx"
Task: "T027 RoundResult in front-end/src/components/games/RoundResult.tsx"
```

## Parallel Example: User Story 3

```text
Task: "T043 admin cases in GuessWordIntegrationTest.java"
Task: "T044 admin DTOs in back-end/.../games/dto/"
Task: "T048 admin strings in es.ts / ro.ts"
Task: "T049 GuessWordForm in front-end/src/components/admin/games/GuessWordForm.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 Setup → Phase 2 Foundational (rules plus their unit test first).
2. Phase 3 US1, then run the dev seed and **STOP and VALIDATE**: play MARIPOSA by URL. This is the "visuals with a dummy word" the request asked to see first.
3. Demo the board.

### Incremental Delivery

1. + US2: the icon after B2, the catalog, list, random and **Siguiente**, and the sign-in gate. Players can find the game.
2. + US3: the teacher's Juegos tab. Real words replace the dev-only samples on the live site.
3. Polish: CLAUDE.md and error-code docs, lint/build, full quickstart.

### Notes

- Never edit `front-end/src/routeTree.gen.ts`; it is regenerated by the router plugin.
- Client-only code (keyboard listener, `getMe`) lives in effects and handlers (SSR).
- Keep `GuessWordRules.java` and `lib/guessWord.ts` limits identical.
- Commit after each phase or logical group.
