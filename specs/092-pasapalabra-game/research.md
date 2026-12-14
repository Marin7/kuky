# Research: Letter-wheel word game ("La rueda de letras")

`/speckit-clarify` resolved every open point in the spec. Each decision below lists what was chosen, why, and what else was considered.

## R1. Keeping words secret during play (FR-013, SC-005)

**Decision**: The server is the referee, and play is **stateless**, as in "Adivina la palabra" (091 R1).
- At the start the browser receives the clues only: `{letter, mode, clue}` for each letter in play, plus the wheel `version`. It never receives a word at that point.
- Each confirmed answer sends the game's **whole answer history**: `POST /api/v1/games/letter-wheel/wheels/{id}/play {version, answers:[{letter, answer}], end}`.
- The pure `LetterWheelRules.judge` checks every answer and returns, for each letter in play, its state (`PENDING`/`RIGHT`/`WRONG`). It adds `word` **only** on `WRONG` letters while playing. Once the game is `FINISHED` (no pending letter, or `end: true`), it returns every word, and for each letter `given` (what was typed).
- Invalid histories are refused with `422 VALIDATION_ERROR`: an answer for a letter not in play, a letter answered twice, an empty answer, or more answers than letters.

**Rationale**:
- It is the same pattern players and code already know from 091.
- Nothing is stored (FR-015), so there is no session table or expiry, and a reload starts over.
- ≤ 27 short answers is a tiny payload, and judging takes microseconds (SC-003).
- The counts and the result are computed on the server, so the browser has no word to leak.

**Known limit (accepted, as in 091)**: a player can learn a word by sending a deliberately wrong answer for that letter in a fresh history. That is exactly what the rules allow (a wrong answer reveals the word), and since no score is recorded, nobody gains from it.

**Alternatives considered**:
- *Send the words to the browser and check there.* This is simplest, but it breaks FR-013.
- *Per-answer stateless check (`{letter, answer}` → `{correct, word?}`) plus a separate finish call.* It is slightly smaller, but the final result would then be assembled by the browser from unverified pieces, and there would be two endpoints instead of one. Replaying the history keeps a single authority and mirrors 091.
- *Server-side game sessions.* These add state, expiry and cleanup. Rejected (Simplicity First, FR-015).

## R2. Storing a wheel: JSONB letters vs. a child table (FR-020)

**Decision**: There is one table, `letter_wheels(id, topic, letters JSONB, display_order, created_at, updated_at)`. `letters` is the array `[{letter, mode, word, clue}]` in alphabetical order. It is always written whole and is validated and normalized by the pure `LetterWheelRules.normalizeLetters` before storage. A DB `CHECK (jsonb_array_length(letters) BETWEEN 10 AND 27)` backs the size rule.

**Rationale**:
- A wheel is edited and played as one unit; nothing ever queries a single letter.
- One `updated_at` gives the round `version` (FR-014) for free.
- It follows the project's habit of JSONB content behind a pure Java normalizer (page blocks, vocabulary).

**Alternatives**: A child table `letter_wheel_letters(wheel_id, letter, …)` with `PRIMARY KEY (wheel_id, letter)`. It gives stronger typing, but every save becomes delete-and-reinsert, two queries per read, and the version must still come from the parent. That isn't worth it at this size.

## R3. Shared character rules with "Adivina la palabra" (FR-007, FR-021)

**Decision**: Extract the generic helpers from `GuessWordRules` into a new pure class, `GameText`:
- `ALPHABET` (27 letters, with Ñ after N)
- `fold` (an explicit map Á→A … Ú/Ü→U, never NFD)
- `collapse` (trim and collapse whitespace)
- `isWordLetter`, `isSeparator`, `badChars`
- `normalizeWordText(raw, min, max, minLetters)`

`GuessWordRules` delegates to them with unchanged behaviour (its tests stay green), and `LetterWheelRules` uses them too. On the front end, `lib/letterWheel.ts` imports the matching helpers already in `lib/guessWord.ts` (`fold`, allowed characters) instead of copying them.

**Answer matching**: `matchKey(s) = fold(collapse(s).toUpperCase(Locale.ROOT))`. An answer is right when `matchKey(answer) == matchKey(word)`. Unlike "Resolver" in 091, **any** characters are accepted (digits and symbols simply don't match), to satisfy the spec's edge case that such answers are judged wrong without a special error. Answers longer than 60 characters are cut to 60 before matching; no word exceeds 30, so they are wrong anyway. Only an empty answer is refused with 422, and the client prevents it before sending.

**Letter fit**: for `STARTS`, `matchKey(word)` must begin with the letter; for `CONTAINS`, the letter must appear somewhere in it. Because the fold map keeps Ñ, "ÑANDÚ" fits Ñ and does not fit N. A mismatch gives 422, with a message naming the letter ("Letra B: la palabra no empieza por B.").

**Alternatives**: Copy the helpers into `LetterWheelRules`. That would leave two folding maps to keep identical, so it was rejected.

## R4. Passing and the order of letters (FR-009)

**Decision**: **Pasar** and choosing the next active letter are **client-only**. The pure function `nextPending(letters, states, current)` in `lib/letterWheel.ts` gives the next letter: the first pending letter after `current` in alphabetical order, wrapping around, or `current` itself when it is the only one pending. The server never hears about passes: they don't change any judgement, and the history only records answers.

**Rationale**: Each pass is instant (SC-003, no request). The server already guarantees one answer per letter, so the order in which the player answered doesn't matter to it.

## R5. The optional timer (FR-016 to FR-018, SC-006)

**Decision**: The timer is **client-side**, chosen on the start screen: `null` (default), 180, 300 or 600 seconds (`TIMER_CHOICES` in `lib/letterWheel.ts`).
- `useCountdown(deadline)` stores an absolute deadline (`Date.now() + duration`) and re-renders every 250 ms through `setInterval`. Background tabs throttle intervals, but the remaining time is always computed from the deadline, so time keeps running (FR-017) and the end is detected on the next tick, or immediately on `visibilitychange`.
- At 0, the hook stops input, discards the typed text and sends `play` with `end: true` to get the final result (FR-018).
- The last 30 seconds get a warning style.
- Screen readers hear the time at 1:00, 0:30 and 0:10, not every second (FR-027).
- The result shows the time left when the game ended earlier.

**Rationale**: The spec treats the timer as a learning aid, not an exam control (Assumptions). Nothing is recorded, so server enforcement would add state without benefit.

**Alternatives**: A server-issued start time checked on each `play`. That needs either stored state or a signed token, which is out of proportion here.

## R6. Showing the right word after a miss (FR-008, clarification)

**Decision**: When `play` returns the just-answered letter as `WRONG`, the board enters a **reveal pause**:
- `WheelClue` shows "La respuesta era: **WORD**" under the clue.
- The answer box is replaced by **Continuar** (also triggered by Enter).
- After 3 s the pause ends on its own and the next pending letter becomes active.
- The timer keeps running during the pause.
- If the miss was the last pending letter, the game ends straight away, and the result screen shows the word.

## R7. Order, many wheels, concurrency (FR-019, FR-024)

**Decision**: Copy the 091 pattern exactly:
- contiguous `display_order 0..n-1`
- create appends
- `PUT …/{id}/position {position}` (1-based, clamped) shifts the wheels in between
- delete compacts
- every order mutation runs under `pg_advisory_xact_lock(hashtextextended('letter-wheel-order', 0))`
- the admin UI offers ↑/↓ plus "Mover a la posición N"

Wheels are not unique, since two wheels may share a topic. The player list has no paging (tens of wheels).

## R8. Ring layout and phones (FR-005, FR-026, SC-004)

**Decision**:
- `LetterRing` places the letters in play on a circle with CSS: each bubble is absolutely positioned with `transform: rotate(θ) translate(r) rotate(-θ)`, θ = i·360°/n starting at the top.
- The ring is a square `min(100%, 26rem)` with its radius in `%`. The bubble size is `clamp(1.6rem, 7.5cqw, 2.4rem)`, using a container query on the ring, so 27 letters fit at 375 px (a ring about 340 px wide has a 3.9 px gap per letter at 1.6 rem bubbles).
- The centre of the ring holds the clue panel on wide screens.
- Below `sm`, the clue panel and answer form move **under** the ring, so the on-screen keyboard can't cover them. The input uses `enterKeyHint="send"`, and the form scrolls into view on focus.

**States** (FR-027: not colour alone):
- pending: neutral outline
- active: primary fill, slightly larger, with `aria-current`
- right: green with a check icon
- wrong: red with a cross icon

Each bubble's accessible name is "Letra B, acertada" and so on. An `aria-live="polite"` region announces the new active letter with its hint and clue, plus each result ("¡Correcto!" / "Incorrecto. La respuesta era …"). Motion is reduced with `motion-reduce`.

**Alternatives**: SVG with `<text>` on a path. It's harder to make accessible and to style with Tailwind, so it was rejected.

## R9. Sample wheel only on local and test setups (FR-025)

**Decision**: Add a second block to the existing dev-only `db/dev/games_seed.sql`, guarded by `WHERE NOT EXISTS (SELECT 1 FROM letter_wheels)`. It holds one 27-letter beginner wheel (topic "Palabras básicas"), using "Contiene" for K, Ñ, W, X and Y. It is never a Flyway location, so production starts empty. Integration tests insert their own wheels.

## R10. Name, icon and catalog (FR-001, Assumptions)

**Decision**:
- Game name: "La rueda de letras".
- Front-end slug: `rueda-de-letras`; API slug: `letter-wheel` (`GameKind.LETTER_WHEEL`).
- New icon `assets/games/letter-wheel.svg` in the 96×96 rounded-square gradient style: a ring of small dots around a centred "A". It is original artwork, with no TV branding.
- `lib/games.ts` widens `GameInfo.slug`/`kind`/keys to unions and appends the entry.
- The catalog page (`juegos.tsx`) already renders every entry of `GAMES`.
- The skip button reads **Pasar** in every language; other strings go in `es.ts`/`ro.ts` under `games.letterWheel` and `admin.games.letterWheel`.
