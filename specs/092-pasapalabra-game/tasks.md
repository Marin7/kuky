---
description: "Task list for 092 — Letter-wheel word game (\"La rueda de letras\")"
---

# Tasks: Letter-wheel word game ("La rueda de letras")

**Input**: Design documents from `specs/092-pasapalabra-game/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R10), data-model.md, contracts/api.md, quickstart.md

**Tests**: Included, following the repo's convention for back-end features (spec 091):
- pure unit tests `GameTextTest` and `LetterWheelRulesTest` (run locally)
- `GuessWordRulesTest` must stay green
- `LetterWheelIntegrationTest`, which runs in CI against Postgres and is skipped locally

**Organization**: Tasks are grouped by user story:
- US1 Play a wheel (P1)
- US2 Play against the clock (P2)
- US3 Find the game in Juegos (P2)
- US4 Teacher creates wheels (P3)

**Naming rule (all tasks)**: the game is "La rueda de letras" and the skip button is "Pasar". Never use the TV show's name in code, strings, icons or comments. When a comment cites this feature, write **"spec 092"**, never the folder path `specs/092-…`, whose name contains it (T053 checks this).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 from spec.md

## Path Conventions

- Back-end package: `back-end/src/main/java/com/kuky/backend/games/` (created by spec 091)
- Back-end tests: `back-end/src/test/java/com/kuky/backend/games/`
- Front end: `front-end/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The table, the dev-only sample wheel and the error codes every story uses.

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V68__letter_wheels.sql` with table `letter_wheels` (data-model.md):
  - Columns: `id UUID PK DEFAULT gen_random_uuid()`; `topic TEXT NOT NULL DEFAULT '' CHECK (char_length(topic) <= 60)`; `letters JSONB NOT NULL CHECK (jsonb_typeof(letters) = 'array' AND jsonb_array_length(letters) BETWEEN 10 AND 27)`; `display_order INT NOT NULL`; `created_at`/`updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
  - A non-unique index `letter_wheels_display_order_idx` on `display_order`.
  - Insert **no rows**. Add a header comment like V67's: spec 092, rules in `LetterWheelRules`, the live site starts empty, and the sample wheel is in `db/dev/games_seed.sql`.
- [X] T002 [P] Append a second block to the dev-only `back-end/src/main/resources/db/dev/games_seed.sql` and update its header comment to mention both games (research R9). The block inserts one wheel at `display_order` 0, topic `'Palabras básicas'`, only `WHERE NOT EXISTS (SELECT 1 FROM letter_wheels)`.
  - `letters` is a JSONB array of all 27 letters in A … N, Ñ, O … Z order, each `{"letter","mode","word","clue"}`, with beginner vocabulary, upper-case words and Spanish clues of at most 200 characters.
  - Use `"STARTS"` for every letter except K, Ñ, W, X and Y, which use `"CONTAINS"` (e.g. K → KIWI "Fruta pequeña, verde por dentro y marrón por fuera."; Ñ → ESPAÑA "País donde está Madrid."; W → SÁNDWICH; X → TAXI; Y → PLAYA).
  - Include at least one accented word, such as A → ÁRBOL, so accent-insensitive answering can be tested.
  - Every word must fit its letter by the rules in data-model.md.
- [X] T003 [P] Create `LetterWheelNotFoundException` (error `LETTER_WHEEL_NOT_FOUND`) in `back-end/src/main/java/com/kuky/backend/games/exception/LetterWheelNotFoundException.java` and `LetterWheelChangedException` (error `LETTER_WHEEL_CHANGED`, message "Esta rueda ha cambiado.") in `back-end/src/main/java/com/kuky/backend/games/exception/LetterWheelChangedException.java`. Model them on `GuessWordNotFoundException.java` and `GuessWordChangedException.java` in the same folder.
- [X] T004 Map both exceptions in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java` next to the `GUESS_WORD_*` handlers: `LETTER_WHEEL_NOT_FOUND` → 404 and `LETTER_WHEEL_CHANGED` → 409, in the `{"error","message"}` shape. Add both codes to the **Games** error line in `CLAUDE.md` ("Error responses" note).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared character helpers, the pure rules, the model, the repository and the front-end API module that every story builds on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Create the **pure** final class `back-end/src/main/java/com/kuky/backend/games/service/GameText.java` (research R3) by **moving** the generic helpers out of `GuessWordRules.java`:
  - `ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"`
  - `fold(char)` and `fold(String)` (explicit map Á/É/Í/Ó/Ú/Ü → A/E/I/O/U/U, never NFD)
  - `collapse(String)`, `isWordLetter(char)`, `isSeparator(char)`, `badChars(String)` and `describe(Set<Character>)`
  - `letterCount(String)`
  - a new `normalizeWordText(String raw, int min, int max, int minLetters)` holding today's `GuessWordRules.normalizeWord` body, with the limits as parameters and the same Spanish messages
  - `normalizePlainText(String raw, int max, boolean required, String fieldName)` for description/clue/topic: control characters → space, collapse, length check

  Then make `GuessWordRules` delegate to `GameText`:
  - `normalizeWord(raw)` = `GameText.normalizeWordText(raw, WORD_MIN, WORD_MAX, MIN_LETTERS)`
  - `GuessWordRules.ALPHABET`, `fold` and `letterCount` keep existing as thin delegates, so callers and `GuessWordRulesTest` don't change
  - Behaviour must not change.
- [X] T006 [P] Write `back-end/src/test/java/com/kuky/backend/games/GameTextTest.java` (JUnit 5, pure):
  - `fold`: Á→A, Ü→U, Ñ unchanged, N unchanged
  - `collapse`
  - `normalizeWordText`: 1-letter minimum works with `(1, 30, 1)`, `hola!` is refused naming `!`, `A--B`, `-AB`, 31 characters
  - `normalizePlainText`: control characters, empty when required, over the maximum

  Then run `./gradlew test --tests '*GameTextTest*' --tests '*GuessWordRulesTest*'` and confirm both pass.
- [X] T007 [P] Add `LETTER_WHEEL("letter-wheel")` to `back-end/src/main/java/com/kuky/backend/games/model/GameKind.java` and update its Javadoc ("Today two games").
- [X] T008 [P] Create the models:
  - record `WheelLetter(char letter, Mode mode, String word, String clue)` with nested `enum Mode { STARTS, CONTAINS }`, in `back-end/src/main/java/com/kuky/backend/games/model/WheelLetter.java`
  - record `LetterWheel(UUID id, String topic, List<WheelLetter> letters, int displayOrder, Instant createdAt, Instant updatedAt)` with `version()` = `updatedAt.toString()` (same as `GuessWord`), in `back-end/src/main/java/com/kuky/backend/games/model/LetterWheel.java`
- [X] T009 Create the **pure** final class `back-end/src/main/java/com/kuky/backend/games/service/LetterWheelRules.java` (no Spring, no I/O; data-model.md "Validation" and "Server judgement"; research R1/R3). Javadoc must say the limits and `wordFitsLetter` are mirrored by `front-end/src/lib/letterWheel.ts` — keep them identical.
  - Constants: `MIN_LETTERS = 10`, `MAX_LETTERS = 27`, `TOPIC_MAX = 60`, `WORD_MAX = 30`, `CLUE_MAX = 200`, `ANSWER_MAX = 60`.
  - `normalizeTopic(String)` → `GameText.normalizePlainText(raw, 60, false, …)`; null gives `""`.
  - `record LetterInput(String letter, WheelLetter.Mode mode, String word, String clue)` and `List<WheelLetter> normalizeLetters(List<LetterInput>)`:
    - null list → error
    - each letter upper-cased with `Locale.ROOT`, a single character, in `GameText.ALPHABET` (an accented vowel is refused); no duplicate
    - mode null → `STARTS`
    - word through `GameText.normalizeWordText(raw, 1, 30, 1)`
    - clue through `normalizePlainText(raw, 200, true, …)`
    - fit through `wordFitsLetter`
    - count 10–27
    - result sorted by `ALPHABET.indexOf`
    - every per-letter error is an `IllegalArgumentException` whose message starts with `"Letra X: "`; count errors read "Una rueda necesita al menos 10 letras (tiene N)."
  - `matchKey(String)` = `GameText.fold(GameText.collapse(s).toUpperCase(Locale.ROOT))`.
  - `boolean wordFitsLetter(String word, char letter, Mode mode)`: STARTS = `matchKey(word).charAt(0) == letter`; CONTAINS = `matchKey(word).indexOf(letter) >= 0`.
  - `boolean isRight(String answer, String word)`: cut the answer to 60 characters, then compare `matchKey`s. Any characters are allowed; they simply don't match.
  - Nested records `Answer(String letter, String answer)`, `LetterResult(char letter, State state, String word, String given)` with `enum State { PENDING, RIGHT, WRONG }`, and `Judgement(boolean finished, List<LetterResult> letters, int right, int wrong, int pending)`.
  - `Judgement judge(List<WheelLetter> letters, List<Answer> answers, boolean end)`:
    - Validate: answers non-null; size ≤ `letters.size()`; each letter in play, at most once; each answer non-blank after trim. Otherwise `IllegalArgumentException` (→ 422).
    - Per letter in wheel order: `PENDING` / `RIGHT` / `WRONG`.
    - `finished = end || pending == 0`.
    - `word` is set only when `WRONG` or `finished`; `given` (the trimmed answer) only when `finished` and the letter was answered.
- [X] T010 [P] Write `back-end/src/test/java/com/kuky/backend/games/LetterWheelRulesTest.java` (JUnit 5, pure), covering every case in quickstart.md "Automated checks":
  - Fit: ÁRBOL/A/STARTS ok; ESPAÑA/Ñ/CONTAINS ok; ESPAÑA/N/CONTAINS refused; ÑANDÚ/N/STARTS refused; ÑANDÚ/Ñ/STARTS ok; CASA/B/STARTS refused with a message starting "Letra B:"; CABRA/B/CONTAINS ok.
  - `normalizeLetters`: 9 letters refused; 10 accepted; a duplicate letter refused; an accented "Á" as a letter refused; lower-case "b" accepted as B; output sorted with Ñ between N and O; words upper-cased.
  - Clue: blank or over 200 refused. Topic: over 60 refused, null → `""`.
  - Matching: "arbol" right for ÁRBOL; "  arbol " right; "espana" wrong for ESPAÑA; "arbol1" wrong; "ARCO   IRIS" right for "ARCO IRIS".
  - `judge`:
    - while playing, a RIGHT letter has no word, a WRONG letter has its word, a PENDING letter has no word and no `given`
    - `end=true` reveals every word and gives `given` only on answered letters
    - answering every letter finishes without `end`
    - counts are correct
    - 422 cases: a duplicate letter, a letter not in play, a blank answer, more answers than letters
- [X] T011 Create `back-end/src/main/java/com/kuky/backend/games/repository/LetterWheelRepository.java`, mirroring `GuessWordRepository.java` method for method:
  - `lockOrder()` with `pg_advisory_xact_lock(hashtextextended('letter-wheel-order', 0))`
  - `findAllOrdered()`, `findById(UUID)`, `count()`
  - `insert(String topic, List<WheelLetter> letters, int displayOrder)`
  - `update(UUID, String topic, List<WheelLetter>)`, which sets `updated_at = now()`
  - `shiftRange(from, to, delta)`, `setOrder(UUID, int)`, `delete(UUID)`, `compactAfter(int)`

  Read and write `letters` as JSONB using the injected `ObjectMapper`: write with `CAST(:letters AS jsonb)`, and map rows to `WheelLetter` with `mode` as its enum name.
- [X] T012 [P] Add to `front-end/src/lib/letterWheel.ts` (new file; research R3–R5, contracts/api.md):
  - Constants mirroring `LetterWheelRules`: `WHEEL_MIN_LETTERS = 10`, `WHEEL_TOPIC_MAX = 60`, `WHEEL_WORD_MAX = 30`, `WHEEL_CLUE_MAX = 200`, `WHEEL_ANSWER_MAX = 60`; plus `TIMER_CHOICES = [180, 300, 600] as const` and `REVEAL_MS = 3000`.
  - Types: `WheelMode = "STARTS" | "CONTAINS"`, `LetterWheelListItem`, `LetterWheelStart` (`letters: {letter, mode, clue}[]`, `version`), `LetterState = "PENDING" | "RIGHT" | "WRONG"`, `WheelLetterState {letter, state, word?, given?}`, `WheelState {status: "PLAYING" | "FINISHED", letters, right, wrong, pending}`, `WheelAnswer {letter, answer}`.
  - Player API calls through the shared API helper used by `lib/guessWord.ts`: `getLetterWheels()`, `startLetterWheel(id)`, `playLetterWheel(id, version, answers, end)`.
  - The pure `nextPending(order: string[], states: Record<string, LetterState>, current: string): string | null` (research R4): the first PENDING letter after `current` in `order`, wrapping around; `current` itself when it is the only one pending; `null` when none is.
  - `matchKey` and `wordFitsLetter(word, letter, mode)` built on `fold` from `lib/guessWord.ts`, with a comment that they mirror `LetterWheelRules`.

**Checkpoint**: The rules are tested, the table exists and the API module compiles. Story work can start.

---

## Phase 3: User Story 1 - Play a wheel (Priority: P1) 🎯 MVP

**Goal**: A signed-in player opens a wheel (the dev sample), answers, passes and comes back on later laps, sees the right word after a miss, can press Terminar, and gets the result with every word.

**Independent Test**: Seed the sample wheel, open `/juegos/rueda-de-letras/{id}` directly and run quickstart.md "Story 1" steps 2–9.

### Back end for User Story 1

- [X] T013 [P] [US1] Create the player DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `LetterWheelListItem(UUID id, int number, String topic, int letterCount)`
  - `LetterWheelStartResponse(UUID id, int number, int total, String topic, List<WheelClueDto> letters, String version)`
  - `WheelClueDto(String letter, String mode, String clue)`
  - `WheelPlayRequest(@NotBlank version, @NotNull List<WheelAnswerDto> answers, boolean end)`
  - `WheelAnswerDto(String letter, String answer)`
  - `WheelStateResponse(String status, List<WheelLetterStateDto> letters, int right, int wrong, int pending)`
  - `WheelLetterStateDto(String letter, String state, String word, String given)`, annotated `@JsonInclude(NON_NULL)` so absent words are omitted

  Use Spanish bean-validation messages like `PlayRequest.java`.
- [X] T014 [US1] Create `back-end/src/main/java/com/kuky/backend/games/service/LetterWheelService.java`, mirroring `GuessWordService.java`:
  - `list()` → items with `number = displayOrder + 1` and `letterCount = letters.size()`
  - `start(String id)` → clues only, **never** words, with `total = repository.count()`
  - `play(String id, WheelPlayRequest)`: load the wheel (a malformed or unknown id → `LetterWheelNotFoundException`); a version mismatch → `LetterWheelChangedException`; map to `LetterWheelRules.judge`; map the result to `WheelStateResponse` with `status` `PLAYING`/`FINISHED`

  Read-only, nothing stored.
- [X] T015 [US1] Create `back-end/src/main/java/com/kuky/backend/games/controller/LetterWheelController.java` at `/api/v1/games/letter-wheel`, mirroring `GuessWordController.java`:
  - `GET /wheels`
  - `GET /wheels/{id}` (String path id)
  - `POST /wheels/{id}/play` with `@Valid @RequestBody WheelPlayRequest`

  `SecurityConfig` already covers `/api/v1/games/**` with `authenticated()`; don't change it.
- [X] T016 [US1] Write the player half of `back-end/src/test/java/com/kuky/backend/games/LetterWheelIntegrationTest.java`, following the setup of `GuessWordIntegrationTest.java` (insert wheels through the repository):
  - signed out → 401 on all three endpoints; a `USER` can list, start and play
  - the list and start responses contain no word (assert on the raw JSON)
  - `play` while PLAYING: a word only on WRONG letters
  - `play` with `end=true`: every word, and `given` on answered letters
  - a stale `version` → 409 `LETTER_WHEEL_CHANGED`
  - a deleted or malformed id → 404 `LETTER_WHEEL_NOT_FOUND`
  - a duplicate letter in answers → 422

### Front end for User Story 1

- [X] T017 [P] [US1] Add the `games.letterWheel.*` strings to `front-end/src/i18n/locales/es.ts` (inside `games`, next to `guessWord`) and the same keys in Romanian to `front-end/src/i18n/locales/ro.ts`. Use these keys exactly (or equivalent keys used consistently by later tasks):
  - **Catalog**: `name` ("La rueda de letras" in **both** languages), `description` (one sentence), `howTo` (a short summary: answer each letter, Pasar to come back later, a wrong answer is final).
  - **Start screen**: `wheelN` ("Rueda {{n}}"), `letterCount` ("{{count}} letras"), `start` ("Empezar"), `timer.label`, `timer.none` ("Sin tiempo"), `timer.minutes` ("{{n}} min").
  - **Play**: `hint.starts` ("Empieza por {{letter}}"), `hint.contains` ("Contiene la {{letter}}"), `answerLabel`, `check` ("Comprobar"), `pass` ("Pasar", the **same** word in ro), `continue` ("Continuar"), `revealed` ("La respuesta era: {{word}}"), `emptyAnswer`, `score.right`, `score.wrong`, `score.pending`, `finish` ("Terminar"), `finishConfirm.*`.
  - **Result**: `result.title`, `result.counts`, `result.timeLeft`, `result.given` ("Tu respuesta: {{answer}}"), `result.unanswered`, `playAgain` ("Jugar otra vez"), `next` ("Siguiente"), `backToList`.
  - **Errors and empty list**: `changed` ("Esta rueda ha cambiado"), `gone` ("Esta rueda ya no existe"), `network`, `empty` ("Todavía no hay ruedas").
  - **Screen readers**: `sr.active` ("Letra {{letter}}. {{hint}}. {{clue}}"), `sr.right`, `sr.wrong`, `sr.letterState.{pending,active,right,wrong}` ("Letra {{letter}}, acertada", …), `sr.timeLeft`.

  Never use the TV show's name.
- [X] T018 [US1] Create the game hook `front-end/src/lib/useLetterWheelGame.ts`, modelled on `lib/useGuessWordRound.ts` (data-model.md "Client"; research R1, R4, R6). Takes `wheelId`.
  - **Loading and start**: loads with `startLetterWheel`. `phase` is `"START" | "PLAYING" | "FINISHED"` plus `error: "signedOut" | "gone" | "changed" | "network" | null`, mapped from 401 / 404 / 409 / other. `begin(timerSeconds | null)` sets PLAYING, activates the first letter and stores the timer choice for US2 (leave a `deadline` field that US2 fills).
  - **Answering**: `answer(text)` ignores blank text (returns `"empty"`) and calls are serialized, so a double confirm counts once. It appends `{letter: active, answer: text}` to the history ref, calls `playLetterWheel(id, version, history, false)` and stores the state.
    - If the response is FINISHED, set `phase = FINISHED` straight away, with no reveal pause: the result already shows every word (research R6).
    - Otherwise, if the active letter came back WRONG, set `reveal = {letter, word}` and start a `REVEAL_MS` timeout that calls `continueAfterReveal()`.
    - Otherwise move to `nextPending`.
  - **Moving on**: `continueAfterReveal()` clears `reveal` and the timeout, then moves to `nextPending`. `pass()` moves to `nextPending` without a request and is ignored during a reveal.
  - **Ending and restarting**: `finish()` calls play with `end=true` → FINISHED. A 409/404 from the `finish()` call sets `error` to `changed`/`gone` exactly like an answer would; no result is shown, because the old wheel's words are no longer trustworthy. `restart()` resets to START with an empty history.
  - **Announcements**: exposes `announcement` for an `aria-live` region — the active letter + hint + clue, each right/wrong result, and the revealed word.
- [X] T019 [P] [US1] Create `front-end/src/components/games/LetterRing.tsx` (research R8). It takes `letters: string[]`, `states`, `active`, and an optional `onSelect` (not used now).
  - A square container `w-[min(100%,26rem)] aspect-square @container relative`.
  - Each bubble is absolutely centred and placed with `transform: rotate(θ) translate(<radius>%) rotate(-θ)`, θ = i·360/n − 90°, starting at the top. Size `clamp(1.6rem,7.5cqw,2.4rem)`.
  - States: pending = neutral outline; active = primary fill, `scale-110`, `aria-current="step"`; right = green with a lucide `Check` icon; wrong = red with an `X` icon. States never rely on colour alone.
  - Each bubble is a non-interactive `<li>` in an `<ol aria-label>` whose accessible name comes from `sr.letterState.*`.
  - `motion-reduce:transition-none`.
  - Accept `children`, rendered in the ring's centre (used on wide screens).
- [X] T020 [P] [US1] Create `front-end/src/components/games/WheelClue.tsx`. Shows the active letter as a big badge, the hint ("Empieza por X" / "Contiene la X") and the clue in the soft-tinted rounded panel style of `ClueCard.tsx`. During a reveal it shows `revealed` with the word in bold and a red accent. Long clues wrap.
- [X] T021 [P] [US1] Create `front-end/src/components/games/WheelAnswerForm.tsx` with props `{onAnswer, onPass, onContinue, revealing, busy, disabled}`.
  - A Shadcn `Input` (`autoComplete="off"`, `autoCapitalize="characters"`, `spellCheck={false}`, `enterKeyHint="send"`, `maxLength` 60, label `answerLabel`), **Comprobar** (submit; Enter submits) and **Pasar** (secondary).
  - Blank submit shows the `emptyAnswer` hint and sends nothing.
  - Clears and refocuses after each answer, and scrolls itself into view on focus (phones).
  - While `revealing`, replace the input with a **Continuar** button that has autofocus, so Enter continues. While revealing, Enter only ever means **Continuar**; nothing is submitted.
- [X] T022 [P] [US1] Create `front-end/src/components/games/WheelScore.tsx`: three compact counters, right (check icon), wrong (cross icon) and pending, each with a text label.
- [X] T023 [P] [US1] Create `front-end/src/components/games/WheelResult.tsx` with props `{state, timeLeftSeconds?, onPlayAgain, next}`, where `next` is a link target or "list".
  - A title, the counts (`result.counts`) and, when given, the time left.
  - A table of every letter: letter, word, state icon + text, and `given` for wrong ones; unanswered letters are labelled `result.unanswered`.
  - Buttons **Jugar otra vez** and **Siguiente** / **Volver a la lista**.
- [X] T024 [US1] Create `front-end/src/components/games/LetterWheelBoard.tsx`, composing T019–T023 with `useLetterWheelGame` state passed in as props.
  - From `sm` up, `WheelClue` sits inside the ring's centre and `WheelAnswerForm` and `WheelScore` below the ring. Below `sm`, the clue and form move under the ring (research R8).
  - A **Terminar** button, available at any time while playing, including during the reveal pause (which it cancels), opens a Shadcn `AlertDialog` (`finishConfirm.*`).
  - An `aria-live="polite"` visually hidden region renders `announcement`.
  - No horizontal scrolling at 375 px.
- [X] T025 [P] [US1] Create `front-end/src/components/games/LetterWheelStart.tsx`. It shows the wheel title (`wheelN` + topic) and the letter count, then **Empezar**. Leave a clearly marked spot where US2 adds the timer choice; for now `onStart(null)`.
- [X] T026 [US1] Create the route `front-end/src/routes/juegos_.rueda-de-letras_.$wheelId.tsx`, modelled on `juegos_.adivina-la-palabra_.$wordId.tsx`:
  - The same `noindex, nofollow` head with title "La rueda de letras — Destino: Español".
  - Wrapped in `GamesSignInGate`; a back link to `/juegos/rueda-de-letras`.
  - Uses `useLetterWheelGame(wheelId)`: START → `LetterWheelStart`; PLAYING → `LetterWheelBoard`; FINISHED → `WheelResult`.
  - The error states use the existing pattern: `changed` → message + Jugar otra vez (`restart`); `gone` → message + back to the list; `signedOut` → the gate's invitation.
  - **Siguiente** loads `getLetterWheels()` and links to the wheel after this one, or to the list after the last.
  - Let TanStack regenerate `routeTree.gen.ts`; never edit it by hand.
- [X] T027 [US1] Verify in the browser (constitution): run quickstart.md "Story 1" steps 2–9 on the seeded sample wheel, including the DevTools check that no word leaks early, plus the "Phone width" and "Accessibility" sections for the play screen.

**Checkpoint**: The game is fully playable by URL. MVP.

---

## Phase 4: User Story 2 - Play against the clock (Priority: P2)

**Goal**: An optional 3/5/10-minute countdown chosen on the start screen. It ends the game when it reaches 0.

**Independent Test**: quickstart.md "Story 2".

- [X] T028 [P] [US2] Create `front-end/src/lib/useCountdown.ts` (research R5):
  - `useCountdown(deadline: number | null, onExpire: () => void)` returns `secondsLeft | null`.
  - Ticks every 250 ms with `setInterval`, always computing from `deadline - Date.now()`, and re-checks on `visibilitychange`.
  - Calls `onExpire` exactly once when it reaches 0, and clears on unmount or deadline change.
  - Client-only, inside `useEffect` (SSR).
- [X] T029 [P] [US2] Create `front-end/src/components/games/WheelTimer.tsx`:
  - Shows `m:ss` with a clock icon; a warning style (amber/red, gentle pulse, `motion-reduce:animate-none`) in the last 30 s.
  - A visually hidden `aria-live="polite"` that announces only at 60, 30 and 10 seconds (`sr.timeLeft`).
- [X] T030 [US2] Add the timer choice to `front-end/src/components/games/LetterWheelStart.tsx`: a radio group (Shadcn `RadioGroup` or toggle buttons) with "Sin tiempo" (default) and `TIMER_CHOICES` as "3 min" / "5 min" / "10 min"; `onStart(seconds | null)`.
- [X] T031 [US2] Extend `front-end/src/lib/useLetterWheelGame.ts`:
  - `begin(seconds)` sets `deadline = Date.now() + seconds*1000` (or null) and uses `useCountdown`.
  - On expiry: stop accepting input, clear any reveal, discard typed text (expose a `timeUp` flag the form uses to reset), and call `finish()` (`end=true`).
  - On a FINISHED reached before expiry, freeze and keep `timeLeftSeconds` for `WheelResult`.
  - The clock keeps running during the reveal pause.
  - If the expiry's `finish()` gets 409/404, the hook shows the `changed`/`gone` state (T018) instead of the result.
- [X] T032 [US2] Show `WheelTimer` in `front-end/src/components/games/LetterWheelBoard.tsx` next to `WheelScore`, only when timed, and pass `timeLeftSeconds` to `WheelResult` from the route `front-end/src/routes/juegos_.rueda-de-letras_.$wheelId.tsx`.
- [X] T033 [US2] Verify in the browser: quickstart.md "Story 2" steps 1–4, including switching tabs for 20 s, expiry within 1 s, and the time left on an early finish.

**Checkpoint**: Timed and untimed games both work.

---

## Phase 5: User Story 3 - Find the game in the Juegos area (Priority: P2)

**Goal**: The game shows up in the Juegos catalog with its own icon, and lists the wheels as numbered cards.

**Independent Test**: quickstart.md "Story 3", plus Story 1 step 1 (header icon → Juegos → the game → the card).

- [X] T034 [P] [US3] Create the icon `front-end/src/assets/games/letter-wheel.svg` (research R10). Match the 96×96 rounded-square gradient style of `assets/games/guess-word.svg`, using a different gradient, with a ring of small white dots around a bold white "A". It is original artwork, with no TV logo or colours copied.
- [X] T035 [US3] Add the game to the catalog in `front-end/src/lib/games.ts`:
  - Widen `GameInfo` (`slug: "adivina-la-palabra" | "rueda-de-letras"`, `kind: "GUESS_WORD" | "LETTER_WHEEL"`, and the three key fields as unions of both games' keys).
  - Append `{slug: "rueda-de-letras", kind: "LETTER_WHEEL", icon: letterWheelIcon, nameKey: "games.letterWheel.name", descriptionKey: "games.letterWheel.description", howToKey: "games.letterWheel.howTo"}`.
  - Check that `components/games/GameCard.tsx` links to `/juegos/${slug}`, or adapt it so both games link correctly.
- [X] T036 [P] [US3] Create `front-end/src/components/games/LetterWheelList.tsx`, modelled on `GuessWordList.tsx`:
  - A grid of numbered cards: "Rueda N", the topic when non-empty, "{{count}} letras". Each links to `/juegos/rueda-de-letras/{id}`.
  - Never a word or a clue.
  - Loading and error states as in `GuessWordList`, and the `games.letterWheel.empty` message ("Todavía no hay ruedas") when the list is empty (the key comes from T017).
- [X] T037 [US3] Create the route `front-end/src/routes/juegos_.rueda-de-letras.tsx`, modelled on `juegos_.adivina-la-palabra.tsx`: `noindex` head, `GamesSignInGate`, the game header (icon, name, how-to), `LetterWheelList` fed by `getLetterWheels()`, and a back link to `/juegos`.
- [X] T038 [US3] Verify in the browser: quickstart.md "Story 3":
  - both games on `/juegos`
  - the card list
  - the signed-out invitation on `/juegos/rueda-de-letras` and on a wheel URL, then returning after sign-in via `?volver=`
  - the empty message

  Also check that `front-end/src/routes/robots[.]txt.ts` already disallows the new paths (the `/juegos` prefix); extend it if not.

**Checkpoint**: Players can find the game without knowing a URL.

---

## Phase 6: User Story 4 - Teacher creates wheels (Priority: P3)

**Goal**: The teacher creates, edits, reorders, deletes and tries wheels in the panel's **Juegos** tab, with row-by-row validation.

**Independent Test**: quickstart.md "Story 4".

### Back end for User Story 4

- [X] T039 [P] [US4] Create the teacher DTOs in `back-end/src/main/java/com/kuky/backend/games/dto/`:
  - `LetterWheelAdminResponse(UUID id, int position, String topic, int letterCount, List<WheelLetterDto> letters, String updatedAt)`
  - `WheelLetterDto(String letter, WheelLetter.Mode mode, String word, String clue)`
  - `SaveLetterWheelRequest(String topic, @NotNull List<WheelLetterDto> letters)`
  - `MoveLetterWheelRequest(@NotNull Integer position)`, modelled on `MoveGuessWordRequest.java`

  An unknown `mode` must yield 400 through the existing unreadable-body handler.
- [X] T040 [US4] Create `back-end/src/main/java/com/kuky/backend/games/service/LetterWheelAdminService.java`, class-level `@Transactional`, mirroring `GuessWordAdminService.java`:
  - `list()`, and `get(UUID)` (404 when unknown)
  - `create(req)`: `lockOrder()`, normalize the topic and letters with `LetterWheelRules`, insert at `count()`
  - `update(id, req)`: normalize, update (bumps `updated_at`)
  - `move(id, position)`: `lockOrder()`, clamp to `1..count`, `shiftRange`, `setOrder`, return the ordered list
  - `delete(id)`: `lockOrder()`, delete, `compactAfter`

  `IllegalArgumentException` from the rules becomes 422 `VALIDATION_ERROR` through the existing handler.
- [X] T041 [US4] Create `back-end/src/main/java/com/kuky/backend/games/controller/LetterWheelAdminController.java` at `/api/v1/admin/games/letter-wheel/wheels`, mirroring `GuessWordAdminController.java`: `GET /`, `GET /{id}`, `POST /` (201), `PUT /{id}`, `PUT /{id}/position`, `DELETE /{id}` (204), as in contracts/api.md.
- [X] T042 [US4] Add the teacher half of `back-end/src/test/java/com/kuky/backend/games/LetterWheelIntegrationTest.java`:
  - a `USER` on admin endpoints → 403
  - create appends last, with letters returned sorted and upper-cased
  - 9 letters → 422; a word that doesn't fit → 422 with a message starting "Letra B:"; an unknown mode → 400
  - update bumps the version, so an old `version` on play → 409
  - move to position 1 and clamping beyond the count
  - delete compacts the positions to 1..n

### Front end for User Story 4

- [X] T043 [P] [US4] Add the teacher API calls to `front-end/src/lib/letterWheel.ts`: types `AdminLetterWheel`, `WheelLetterInput {letter, mode, word, clue}` and `LetterWheelInput {topic, letters}`, and the calls `adminListLetterWheels`, `adminGetLetterWheel`, `adminCreateLetterWheel`, `adminUpdateLetterWheel`, `adminMoveLetterWheel` and `adminDeleteLetterWheel`, in the style of the `admin*GuessWord` functions.

  Add the pure `checkLetterRow(row): string | null` (empty row → null; partly filled → a "missing word/clue" message; else the word characters via `normalizeGuessWord`-style checks with min 1, the clue length, and `wordFitsLetter`) and `filledCount(rows)`, mirroring `LetterWheelRules`.
- [X] T044 [P] [US4] Add the `admin.games.letterWheel.*` strings to `front-end/src/i18n/locales/es.ts` (inside `admin.games`) and the same keys to `ro.ts` (done in `es.ts` only: `ro.ts` has no `admin.games` block because the panel is Spanish-only, as for spec 091):
  - section title "La rueda de letras", "Nueva rueda", topic label and placeholder
  - row labels: "Empieza por" / "Contiene", Palabra, Pista
  - the "{{filled}} de 27 letras" counter, "Se necesitan al menos 10 letras"
  - row errors (no fit, missing word, missing clue, invalid characters)
  - Guardar / Cancelar, delete confirmation, Mover a la posición, Probar, empty list
- [X] T045 [P] [US4] Create `front-end/src/components/admin/games/WheelLetterRow.tsx`, one compact row for a letter:
  - a letter badge, a Shadcn `Select` (Empieza por / Contiene), a word `Input` (`maxLength` 30, upper-case display) and a clue `Input` or one-line `Textarea` (`maxLength` 200)
  - the row error under it in red with `aria-describedby`, and a red ring on the row when invalid
- [X] T046 [US4] Create `front-end/src/components/admin/games/LetterWheelForm.tsx`, a create/edit Shadcn `Dialog` modelled on `GuessWordForm.tsx`, wide (`max-w-4xl`) with a scrollable body:
  - a topic field, then 27 `WheelLetterRow`s in `ALPHABET` order (from `lib/guessWord.ts`), pre-filled from the wheel when editing
  - a sticky footer with the "N de 27 letras" counter, the minimum-10 message and **Guardar**, disabled while any row has an error or fewer than 10 rows are filled
  - live validation with `checkLetterRow`; only filled rows are sent
  - a server 422 message is shown at the top, and the dialog stays open with the input kept
- [X] T047 [US4] Create `front-end/src/components/admin/games/LetterWheelAdmin.tsx`, modelled on `GuessWordAdmin.tsx`:
  - a section header with **Nueva rueda**
  - a list with position, "Rueda N", topic and letter count
  - ↑/↓, a "Mover a la posición" number field + button, Editar (opens `LetterWheelForm` with `adminGetLetterWheel`), Eliminar (`AlertDialog`), and **Probar**, a link to `/juegos/rueda-de-letras/{id}`
  - the empty state
  - every mutation reloads, or uses the returned list
- [X] T048 [US4] Render `<LetterWheelAdmin />` after `<GuessWordAdmin />` in `front-end/src/components/admin/games/GamesTab.tsx`, and update its comment ("one section per game").
- [X] T049 [US4] Verify in the browser: quickstart.md "Story 4" steps 1–8, including the mid-game edit giving "Esta rueda ha cambiado" in a second browser.

**Checkpoint**: The teacher can build real teaching material; the game no longer depends on the sample wheel.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T050 [P] Update `CLAUDE.md`:
  - Extend the **Games** note with "La rueda de letras" (spec 092, `V68__letter_wheels.sql`): JSONB letters, 10–27 letters, STARTS/CONTAINS fit, `GameText` shared with `GuessWordRules`, stateless judging of the answer history (words only on WRONG letters until FINISHED), passes and timer client-only, `/api/v1/games/letter-wheel/**` and `/api/v1/admin/games/letter-wheel/wheels`, the advisory lock `letter-wheel-order`, the dev seed, and the mirrors in `lib/letterWheel.ts` (keep identical).
  - Add the `/juegos/rueda-de-letras` and `/juegos/rueda-de-letras/{id}` rows to "Current pages", and mention the wheel section in the `/panel` Juegos tab description.
- [X] T051 Run `cd front-end && npm run lint && npm run format` and `npm run build`, and fix any issues in the new files.
- [X] T052 Run `cd back-end && ./gradlew build`; the pure tests must pass locally, and the integration tests run in CI.
- [X] T053 Final pass on the whole of quickstart.md in the browser, at desktop width and at 375 px. Confirm that nowhere in the UI or code is the TV show's name used: run `git grep -i "pasa.palabra" -- back-end front-end`, which must find nothing outside the `specs/` folder.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: T005 before T009 and T011; T008 before T009 and T011; T009 before T010 runs green. **Blocks all stories.**
- **US1 (Phase 3)**: after Phase 2. MVP.
- **US2 (Phase 4)**: after US1 (it extends `LetterWheelStart`, `useLetterWheelGame` and `LetterWheelBoard`).
- **US3 (Phase 5)**: after Phase 2. Independent of US1 in code (only links to the play route), so it can run in parallel with US1/US2; its browser check needs US1's route.
- **US4 (Phase 6)**: the back end after Phase 2, independent of US1–US3. The **Probar** link and the mid-game edit check need US1.
- **Polish (Phase 7)**: after all stories.

### Within Each Story

- DTOs → service → controller → integration test.
- Strings and pure lib → hook → components → route → browser check.

### Parallel Opportunities

- Phase 1: T002 and T003 in parallel (T004 after T003).
- Phase 2: T006, T007, T008 and T012 in parallel once T005 is done; T010 is in parallel with T011.
- US1: T013 and T017 in parallel; T019–T023 and T025 in parallel (separate component files).
- US2: T028 and T029 in parallel.
- US3: T034 and T036 in parallel, and alongside US1.
- US4: T039, T043, T044 and T045 in parallel.

---

## Parallel Example: User Story 1

```text
Task: "T019 [P] [US1] LetterRing.tsx"
Task: "T020 [P] [US1] WheelClue.tsx"
Task: "T021 [P] [US1] WheelAnswerForm.tsx"
Task: "T022 [P] [US1] WheelScore.tsx"
Task: "T023 [P] [US1] WheelResult.tsx"
Task: "T025 [P] [US1] LetterWheelStart.tsx"
```

## Parallel Example: User Story 4

```text
Task: "T039 [P] [US4] admin DTOs"
Task: "T043 [P] [US4] teacher API calls + checkLetterRow in lib/letterWheel.ts"
Task: "T044 [P] [US4] admin strings in es.ts/ro.ts"
Task: "T045 [P] [US4] WheelLetterRow.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup → Phase 2 Foundational: the rules are tested and `GuessWordRulesTest` stays green.
2. Phase 3 (US1): play the seeded sample wheel by URL.
3. **Stop and validate**: quickstart.md Story 1, phone width, accessibility.

### Incremental Delivery

1. US1 → a playable game (sample wheel).
2. US2 → the optional timer.
3. US3 → discoverable from Juegos.
4. US4 → the teacher makes real wheels; the live site starts having content.
5. Polish → docs, lint and build, a final quickstart pass.

### Notes

- Keep the mirrored limits (`LetterWheelRules` ↔ `lib/letterWheel.ts`) identical.
- The words must never be in the list or start responses; check the raw JSON in tests and DevTools.
- Commit after each phase or logical group.
