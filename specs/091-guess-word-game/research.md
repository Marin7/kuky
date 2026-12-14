# Research: Games section and "Adivina la palabra"

All open points from the spec and Technical Context are resolved below. Each decision lists what was chosen, why, and what else was considered.

## R1. Keeping the word secret during play (FR-013, SC-006)

**Decision**: The server is the referee, and play is **stateless**. While playing, the browser never receives the word. It receives the description, the tile layout (letter slots as `null`, spaces and hyphens shown) and the number of lives. Each move is sent as the **whole move history** of the round, `POST /api/v1/games/guess-word/words/{id}/play {moves:[…]}`. The server replays the moves in order with the pure `GuessWordRules.play`. It answers with the revealed tiles, the letters tried (right/wrong), the wrong whole-word answers, the lives left and the status. It adds the full `word` (plus a per-tile "found by the player" mask) only once the round is `WON` or `LOST`.

**Rationale**:
- This is the same rule the lesson activities follow ("the answer never reaches non-teachers"; the server checks).
- Nothing is stored (FR-014), so there is no session table, cleanup or expiry, and a reload simply starts over.
- Replaying ≤ 27 letters plus a few words costs microseconds, so SC-003 (< 0.5 s) only depends on one request.
- Moves after the round has ended are ignored by the replay. A client that sends a doctored history gets exactly what an honest one with the same moves would get.

**Known limit (accepted)**: a visitor can "probe" by starting fresh rounds, for example by sending `[{letter:"A"}]` alone to learn where A sits. That is the same as reloading and starting again, which the spec allows. The word itself is never sent before the round is over, which is all FR-013 asks for.

**Alternatives considered**:
- *Send the word to the browser and check locally.* This is the simplest option, but it breaks FR-013: the word would be readable in the network data.
- *Send a hash of the word.* With a 27-letter alphabet and short words it can be brute-forced, and accent folding complicates it. Rejected.
- *Server-side round sessions (a table or memory keyed by round id).* This adds state, expiry and cleanup, and goes against "nothing stored". Rejected per Simplicity First.

## R2. Where the rules live (FR-005)

**Decision**: One pure Java class, `GuessWordRules` (`games/service/`), unit-tested in `GuessWordRulesTest`, holds:
- `MAX_LIVES = 6`
- word limits: 2–30 characters, at least 2 letters
- description limit: ≤ 300 characters
- the alphabet (A–Z plus Ñ)
- `normalizeWord`: trim, collapse inner whitespace, upper-case with `Locale.ROOT`, validate characters
- `fold`: Á/É/Í/Ó/Ú/Ü → base vowel; Ñ is kept
- `play(word, moves)` → `RoundState`

The front-end mirror `lib/guessWord.ts` holds only what the **teacher form** needs for instant feedback (limits, allowed characters, `normalizeWord`, `letterCount`). It never contains play logic, because the browser cannot play without the word. Keep the two identical, as with the other mirrored limits.

**Rationale**: The rules are code, as the user asked. Having a single authority on the server is what makes R1 possible.

**Alternatives**: Storing rules per game in the database, such as lives per word, was rejected: the spec fixes the rules in code.

## R3. Accent folding and Ñ (FR-007, FR-010a)

**Decision**: Use an explicit character map instead of Unicode decomposition.
- Folding: `Á→A, É→E, Í→I, Ó→O, Ú→U, Ü→U`. Everything else maps to itself, so `Ñ` stays `Ñ`.
- A letter guess `L` (always a base letter A–Z or Ñ) reveals each word position whose folded character equals `L`.
- A whole-word answer is normalized (trim, collapse spaces, upper-case) and then folded per character. It is right when it equals the folded word, comparing spaces and hyphens literally.

**Rationale**: NFD decomposition would turn Ñ into N + combining tilde and wrongly merge N and Ñ. A six-entry map is obvious and easy to test.

**Allowed input on Resolver**: letters (including accented ones), spaces and hyphens, 1–60 characters after trimming. Anything else, or an empty answer, gets `422 VALIDATION_ERROR` from the server; the front end checks the same rule first, so no life is lost. A wrong answer of a different length is simply wrong and costs 1 life.

## R4. Choosing a word: list and random (FR-011, FR-019)

**Decision**:
- The list endpoint returns every word as `{id, number, letterCount}` in the teacher's order, and never the word or the description.
- **Palabra al azar** and the random **Siguiente** pick on the client from that list, excluding the word just played when there are at least 2.
- The play route carries `?modo=lista|azar` so **Siguiente** knows which rule to follow.
- In list mode the next id comes from the list too.

**Rationale**: The list is already loaded and holds nothing secret, so a random endpoint would add nothing. Ids are opaque UUIDs, so picking one reveals nothing (FR-019).

**Alternatives**: A server `GET …/random` endpoint. It isn't needed, and it would add one more round-trip.

## R5. Many words and fast reordering (FR-018a, SC-007)

**Decision**:
- No cap on the number of words. Reordering is a **move to position** operation: `PUT /api/v1/admin/games/guess-word/words/{id}/position {position}` (1-based, clamped to `1..count`). The server shifts the words in between with one `UPDATE … SET display_order = display_order ± 1 WHERE display_order BETWEEN …`, then places the word.
- The teacher UI offers ↑/↓ (position ± 1) plus a small "Mover a la posición N" number field per row. That gives any position in two actions, well under 30 s.
- The lists are plain, fully loaded tables or grids: 500 short rows is a few tens of kilobytes and renders instantly. No paging.
- All order mutations (create appends, move, delete compacts) take `pg_advisory_xact_lock(hashtextextended('guess-word-order', 0))` first, so concurrent edits cannot corrupt the contiguous `0..n-1` positions. This follows the same idea as the exam email lock.

**Alternatives**:
- *Full-list reorder*, as for units, where the client sends every id. That means up to 500 ids per move and a mismatch on any concurrent create. Rejected for unlimited lists.
- *Drag-and-drop.* It is clumsy over hundreds of rows. Kept out; ↑/↓ plus the position field covers it.

## R6. Access: signed-in only (FR-003)

**Decision**:
- **API**: add an explicit `.requestMatchers("/api/v1/games/**").authenticated()` in `SecurityConfig`. The catch-all already requires authentication, but the explicit line documents the intent and guards against a future `permitAll` above it. Teacher management lives under the existing `/api/v1/admin/**` (`hasRole("ADMIN")`).
- **Front end**: a `GamesSignInGate` component wraps every `/juegos*` route. It uses `useSignedIn`, so nothing is shown while the state is "unknown" (no flash). When signed out it shows the invitation with a link to `/cuenta?volver=<current path>`.
- `/cuenta` gets an optional `volver` search parameter, validated as a same-site path (one leading `/`, never `//`, the same rule as `isSafeHref`). After a successful sign-in or registration it navigates there.
- An expired session mid-round shows up as a 401 on `play`. The page then shows the same invitation, and the round starts over after sign-in.

**Alternatives**: Hiding the games icon from signed-out visitors was rejected: the spec wants the icon visible to everyone, for discoverability.

## R7. Game catalog: back-end table or code?

**Decision**: There is **no `games` table**. Game kinds are code: a Java enum `GameKind { GUESS_WORD }` (path slug `guess-word`) and a front-end catalog `lib/games.ts` (slug `adivina-la-palabra`, icon, i18n keys for the one-line description and how-to-play). Each kind owns its instance table, today `guess_word_words`.

**Rationale**: Game kinds change only when code changes (FR-005). A table would just mirror an enum. Different future games will need different instance shapes, so a generic "instances" table with JSON would only defer the modelling.

**Alternatives**: A `games` table plus a generic `game_instances(game_id, content jsonb)` table was rejected: there is only one game today (YAGNI), and it would weaken validation.

## R8. Sample word MARIPOSA only on local and test setups (FR-020)

**Decision**: A dev-only seed script, `back-end/src/main/resources/db/dev/games_seed.sql`, is **not** a Flyway migration and follows the convention of `units_seed.sql` / `full_seed.sql`. It inserts MARIPOSA plus three edge-case words (CANCIÓN, PINGÜINO, ARCO IRIS) only when the table is empty. It is run by hand with `psql` and is documented in quickstart.md. Integration tests (CI) insert their own words. The live site is never seeded.

**Alternatives**:
- *A Flyway migration.* It would also run in production. Rejected per the clarification.
- *A local-profile `CommandLineRunner`.* That is code that exists only for dev data, and the project already has a seed-script convention.

## R9. Word uniqueness and casing (FR-016, FR-018)

**Decision**: Words are stored **already normalized** (upper-case, trimmed, inner spaces collapsed), and `UNIQUE (word)` on the table enforces FR-018. Accents count, so ARBOL ≠ ÁRBOL, matching "equal ignoring case" in the spec. A violation is mapped to `409 DUPLICATE_GUESS_WORD`. The description is plain text, trimmed, with control characters removed, 1–300 characters; bean validation gives 400 and a rule violation gives 422, following the project's conventions.

## R10. Visual design of the game screen (FR-022, FR-023, SC-005)

**Decision**: A card in the site's style, laid out top to bottom:
1. Header line: "Adivina la palabra · Palabra N", a close or back link to the list, and the lives shown as **6 hearts**. A lost life turns a heart grey with a small shake animation (`motion-reduce` = none).
2. **Clue** box: the description in a soft-tinted rounded panel with a lightbulb icon.
3. **Tiles**: one rounded square per letter, with a bottom border while empty. A revealed letter flips in. Spaces are gaps and hyphens are shown as "-". Tile size comes from `clamp()` plus wrapping at word boundaries, so a 15-letter word fits 375 px.
4. **Keyboard**: three rows, QWERTY order with Ñ after L as on a Spanish keyboard. Keys turn green with a check when right and muted red with a cross when wrong, and are disabled once tried. Physical keys are handled with a `keydown` listener; letters only, and dead-key accents are ignored.
5. **Resolver** button below the keyboard. It opens an inline input with **Comprobar** and **Cancelar**. Repeated wrong answers are listed under it as "Ya probado".
6. On the **end** state, a banner replaces the keyboard: won ("¡Muy bien!") or lost ("¡Casi!"). The full word is shown; on a loss, the letters the player didn't find are in a different colour. Buttons: **Jugar otra vez** and **Siguiente** (or **Volver a la lista**).

For screen readers, an `aria-live="polite"` region announces each result ("La letra A está 2 veces", "La letra T no está. Te quedan 5 vidas", "¡Has ganado!"), and each key's accessible name is "Letra A".

**Games icon**: a new `assets/games/games.svg` in the same 96×96 rounded-square gradient style as the course icons: a teal/green gradient with a white puzzle piece or dice glyph. It sits in the header after B2, behind its own left border.

**Visuals with the dummy word**: verified in the browser against the dev seed (MARIPOSA), as quickstart.md describes.
