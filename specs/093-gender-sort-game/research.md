# Research: Gender-sort game ("¿El o la?")

No NEEDS CLARIFICATION items were left after `/speckit-clarify`: the timer is a whole-round countdown of 1/2/3 minutes, and Repasar fallos replays wrong and not-sorted words. These are the design decisions.

## R1 — Judging: one stateless request per sort, plus a final reveal

**Decision**: `POST …/sets/{id}/sort` `{version, wordId, article}` → `{correct, article, note}`, read-only. When the round ends (all sorted, or time up), the browser calls `POST …/sets/{id}/reveal` `{version}` → every word's `{id, article, note}`, used for the result list. Both endpoints check `version` (the set's `updated_at`): a different one → `409 GENDER_SORT_SET_CHANGED`, a missing set → 404.

**Rationale**:
- The articles stay on the server until each word is sorted (FR-013, SC-005), with no round stored (FR-015).
- Unlike "Adivina la palabra" (lives) and "La rueda de letras" (laps, final state), a sort depends on nothing before it. Sending the whole history would only make requests grow to 60 entries for no gain.
- The note travels with the answer because it is shown right after a mistake (FR-008).

**Alternatives considered**:
- History replay like specs 091/092: rejected, there is no cross-move rule to enforce.
- Sending the articles with the start response and judging in the browser: rejected, it breaks FR-013.
- Server-side round sessions: rejected, stored state for no benefit.

**Accepted limitation**: a player can call `sort` or `reveal` at any time and learn articles. That is the same as playing or ending a round: the spec's rule is only that the page never shows an article before the player has acted. Nothing is recorded, so nobody gains from it (same reasoning as Terminar in spec 092).

## R2 — Storage: one table, words as JSONB with stable ids

**Decision**: `gender_sort_sets(id, topic, words JSONB, display_order, created_at, updated_at)`. `words` is `[{id, word, article, hint, note}]`, 10–60 entries (checked in SQL too). Ids are UUIDs: kept when the request sends a valid id that is unique in the set, otherwise assigned, the same rule as page vocabulary (spec 084).

**Rationale**:
- A set is always read and written whole, and words never exist outside their set. Spec 092 uses the same JSONB-per-instance shape.
- Ids let `sort` name a word unambiguously, even when two rows share a noun with different hints (el/la cometa).

**Alternatives considered**: a child table `gender_sort_words`. Rejected: more SQL and repository code, with no query that needs it.

## R3 — Text rules (reuse `GameText`)

**Decision**: in `GenderSortRules`:
- **word** = `GameText.normalizeWordText(raw, 1, 30, 1)` then `toLowerCase(Locale.ROOT)`. It keeps the allowed characters (Spanish letters, spaces, hyphens), collapses whitespace and stores lower case, e.g. "Águila" → "águila".
- **hint** = `normalizePlainText(raw, 40, false, "La pista")`.
- **note** = `normalizePlainText(raw, 150, false, "La nota")`.
- **topic** ≤ 60, the same as spec 092.
- **Duplicate key** = `GameText.fold(word.toUpperCase()) + "|" + GameText.fold(hint.toUpperCase())`. Accents and case are ignored, Ñ ≠ N.

Duplicates → 422 naming both rows (1-based positions). The front end mirrors the limits and the key in `lib/genderSort.ts` to flag rows live; keep them identical.

**Rationale**: the same accepted alphabet and folding as the other games. Lower case is how learners see nouns in a dictionary.

**Alternatives considered**: storing upper case like the other games. Rejected: "EL MAPA" reads like shouting and hides accents less clearly.

## R4 — Word order: shuffled in the browser

**Decision**: `shuffle()` in `lib/genderSort.ts` (Fisher–Yates with `Math.random`). If a round of 2 or more words comes out in the same order as the previous round on this page, it reshuffles until the order differs (FR-005, scenario 11).

**Rationale**: the order is not secret and the server judges each word by id, so there is nothing to protect.

## R5 — Countdown

**Decision**: reuse `useCountdown(deadline, onExpire)` from spec 092.
- The deadline is set when the first word flies in: `Date.now() + minutes × 60 000`.
- The countdown keeps running in background tabs and during the mistake pause.
- Last 10 s: warning style (FR-010).
- Screen-reader announcements at 30 s and 10 s left, and at time up (FR-025).
- On expiry: the input is locked, a sort still awaiting its response is ignored, the not-yet-sorted words (including the one on screen) count as not sorted, then `reveal` runs.
- Durations are `[1, 2, 3]` minutes, 1 preselected; the last choice is kept for Repasar fallos and Jugar otra vez within the page.

## R6 — Interaction: drag, tap, keys; fly-in

**Decision**:
- **Drag**: one `@dnd-kit/core` `DndContext` in `GenderSortBoard` (`PointerSensor`, activation distance 6 px, like the page builder; this also covers touch). `FlyingWord` is the draggable and the two `ArticleDropBox`es are droppables. Dropping outside both snaps back.
- **Tap/click**: each box is also a `<button>` that sorts the current word.
- **Keys**: ← or `E` → el, → or `L` → la, Enter continues during a mistake. The hints are shown on the boxes. Listeners are active only while a word is in play, not in text fields.
- **Double-sort guard**: the hook holds a `pending` flag from the first sort until its response (edge case "sorting twice quickly").
- **Fly-in**: a CSS keyframe (from above with a slight fade and scale) on each new word card, keyed by word id; `motion-reduce:animate-none`.
- **Feedback**: a right/wrong flash on the chosen box with a ✓/✗ icon, so it is not colour alone; `aria-live` announces "Correcto" or "Incorrecto: el mapa".

**Rationale**: `@dnd-kit` is already in the bundle and keyboard/touch-tested in lesson activities. Three equivalent inputs satisfy FR-007 and accessibility.

**Alternatives considered**: words physically falling across the screen. Rejected by the clarification: no per-word time limit.

## R7 — Paste box syntax (teacher)

**Decision**: client-only `parsePastedWords(text)`:
- One entry per non-empty line, matching `^\s*(el|la)\s+(.+?)\s*$` (case-insensitive).
- An optional trailing `(…)` becomes the hint, e.g. `la cometa (juguete)`.
- Other lines are returned as `unrecognized` with their line numbers and are not added (FR-020).
- Parsed rows are appended to the form's rows and then validated like hand-typed rows. Nothing new goes to the server.

## R8 — Repasar fallos: client-only

**Decision**: the hook keeps the ids of the round's wrong and not-sorted words. **Repasar fallos** opens the start screen (duration preselected) and then starts a round over those ids only. The same `version` is used, so an edit in between → 409 "Esta lista ha cambiado". `reveal` returns the whole set, and the result list shows only the round's words.

**Rationale**: no server change; the rules are identical (FR-012a).

## R9 — Errors

`404 GENDER_SORT_SET_NOT_FOUND`, `409 GENDER_SORT_SET_CHANGED`. A `wordId` not in the set → `422 VALIDATION_ERROR`. An unknown `article` value → `400 VALIDATION_ERROR` (unreadable body, since spec 085). These are mapped in `GlobalExceptionHandler` and added to `contracts/api.md` and CLAUDE.md's error list.

## R10 — Names and addresses

- Game name "¿El o la?", catalog slug `el-o-la`, routes `/juegos/el-o-la` and `/juegos/el-o-la/{setId}` (gated with `GamesSignInGate`, `noindex`).
- API slug `gender-sort`, `GameKind.GENDER_SORT`.
- Cards read "Lista N".
- The teacher's tab section is titled "¿El o la?".
- Order lock: `pg_advisory_xact_lock(hashtextextended('gender-sort-order',0))`.

The `robots.txt` `Disallow: /juegos` already covers the new pages.

## R11 — Dev sample set

**Decision**: append to `db/dev/games_seed.sql`, inserted only when `gender_sort_sets` is empty: "Primeras palabras", about 20 nouns including the traps:
- with a note: el mapa, el día, el problema, la mano, la foto, la moto, la radio, el agua ("Es femenina, pero lleva *el* en singular: las aguas."), el águila (note)
- el/la cometa as two rows with hints "astronomía" and "juguete"
- plain: el sofá, la canción, el corazón, la nariz, el lápiz, la leche, el coche, la calle, el árbol, la flor

The production database starts empty (FR-023).
