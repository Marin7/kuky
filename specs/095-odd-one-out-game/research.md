# Research: Odd-one-out game ("El intruso")

All decisions below follow the existing games (specs 091–094). No NEEDS CLARIFICATION items remain: the three open points were settled in `/speckit-clarify` (no end-of-round reveal, no Terminar, no `,` `*` `|` in items).

## R1 — Per-pick judging, no reveal

**Decision**: Each pick is one read-only request, `POST /api/v1/games/odd-one-out/sets/{id}/pick` `{version, groupId, itemId}` → `{correct, intruderId, explanation}`. That request is the only one that discloses an intruder or an explanation. There is no `reveal` endpoint. The list and start responses carry the items of every group (needed to play and to list "Sin responder" groups in the result) but never which one is the intruder.

**Rationale**: Each group is judged on its own, like a sort in the choice-sort game, so there is no history to replay (unlike Adivina la palabra / La rueda de letras). The clarification removed the end-of-round reveal, so the result list builds itself from the pick answers already received.

**Alternatives considered**:
- A reveal at the end, like the choice-sort game. Rejected in clarification.
- Sending the whole round's picks at the end. Rejected: no per-pick feedback.
- Hashing the intruder in the start response. Rejected: easy to brute-force over 4 items and adds complexity for no gain.

## R2 — Storage: one table, groups as JSONB

**Decision**: `odd_one_out_sets(id, topic, groups JSONB, display_order, created_at, updated_at)`. `groups` is `[{id, items:[{id, text}×4], intruderId, explanation}]` in the teacher's order, always written already normalized by `OddOneOutRules`. A `CHECK` keeps it an array of 5–30 entries (the `CASE` form from V69, because Postgres may evaluate `jsonb_array_length` before `jsonb_typeof`). The intruder is stored as `intruderId` on the group, not as a flag on each item, so "exactly one" holds by construction.

**Rationale**: A set is always read and written whole; groups are never queried on their own. Same shape as `choice_sort_sets` and `letter_wheels`.

**Alternatives considered**:
- `odd_one_out_groups` and `odd_one_out_items` tables. Rejected (Simplicity First): three tables and ordering logic for data that is always loaded whole.
- Reusing `choice_sort_sets` with a new kind. Rejected: a different item shape (group of 4 with an intruder) would make `ChoiceSortRules` branch everywhere.

## R3 — Stable ids; the form sends the intruder by index

**Decision**: The teacher's request is `{topic, groups:[{id?, items:[{id?, text}×4], intruderIndex, explanation}]}`. `OddOneOutRules` keeps a group id or item id when it is a valid UUID not already used in the set (ids are unique across the whole set, groups and items together); otherwise it assigns a new one. `intruderIndex` (0–3) points at the item in the order sent, and the stored `intruderId` is that item's (kept or new) id. Admin responses return the ids and `intruderIndex`.

**Rationale**: Ids kept across edits (FR-026) let the form round-trip rows without losing identity, as in choice sort. Sending an index avoids the problem that a newly typed item has no id yet when the teacher clicks the radio.

**Alternatives considered**: Sending `intruderId` from the form. Rejected: new items have no id, so the client would have to invent UUIDs.

## R4 — Item text and duplicates

**Decision**:
- Item: `GameText.normalizePlainText(raw, 40, true, "El elemento")` (control characters to spaces, whitespace collapsed, trimmed, 1–40), the teacher's case and accents kept. Then it is refused if it contains `,`, `*` or `|` ("No puede contener comas, asteriscos ni barras verticales.").
- Explanation: `normalizePlainText(raw, 200, false, "La explicación")`; control characters (line breaks included) become spaces, so it never spans lines.
- Topic: `normalizePlainText(raw, 60, false, "El tema")`.
- Duplicate key within a group: `GameText.fold(collapse(text).toUpperCase(Locale.ROOT))`. Accented vowels fold to their base letter; Ñ stays distinct from N.

Errors are thrown as `IllegalArgumentException` with Spanish messages naming the group (and item) number, e.g. "Grupo 3, elemento 2: …" → 422 `VALIDATION_ERROR`. `lib/oddOneOut.ts` mirrors the limits, the forbidden characters and `duplicateKey` for the live checks. Keep them identical.

**Rationale**: Reuses `GameText` unchanged, the same fold as every other game.

## R5 — Shuffling in the browser

**Decision**: The start response lists groups and items in the teacher's order. At the start of each round the hook shuffles the groups and, separately, the 4 items of each group, with the existing `shuffle` from `lib/choiceSort.ts`. Passing the previous order means a replayed round never starts with the same group order, and a replayed group never shows its items in the same arrangement (the hook keeps the last item order per group).

**Rationale**: The order has no bearing on judging, and the server stays stateless. Importing the existing helper avoids a second copy; moving it to a shared module is not needed for one more caller.

## R6 — Optional countdown

**Decision**: `TIMER_CHOICES = [0, 2, 3, 5]` minutes, `0` = none and preselected. When timed, `useCountdown(deadline)` drives the end (the deadline is set when the first group appears and keeps running during feedback and while the tab is hidden), and `WheelTimer` shows it, with the same warn/urgent look and screen-reader announcements as La rueda de letras. When time runs out, the group on screen and the ones not yet shown become unanswered, and any pick still in flight is ignored. When not timed, the elapsed time is still measured for "time used".

## R7 — Picking, feedback and keys

**Decision**:
- Items are `<button>`s labelled with their number (1–4) and text. Keys `1`–`4` pick by shown position. While a pick is in flight or answered, further clicks and keys are ignored (single-pick lock).
- Right: the item turns green with a check icon, the explanation (if any) shows, and after `RIGHT_MS = 2000` the next group comes; Continuar or Enter skips the wait.
- Wrong: the picked item turns red with an X icon, the intruder green with a check, the explanation shows, and the game waits for Continuar/Enter. Number keys are ignored meanwhile.
- An `aria-live="polite"` region announces "Correcto" / "Incorrecto: el intruso es «X»" plus the explanation. Focus moves to Continuar after a wrong pick.
- Under `prefers-reduced-motion`, the transitions between groups and the colour fades are disabled (`motion-reduce:` utilities).
- Errors: 409 → "Esta lista ha cambiado" + Jugar otra vez; 404 → "Esta lista ya no existe" + back to the list; 401 → sign-in invitation; network → "No se pudo comprobar, inténtalo de nuevo" with the group still in play.

## R8 — Result and review round, client-only

**Decision**: The hook keeps, per group of the round, `{outcome: RIGHT|WRONG|UNANSWERED, pickedId?, intruderId?, explanation?}` from the pick responses. The result sorts wrong, then unanswered, then right groups, and shows the counts and the time used. Unanswered groups show their items with "Sin responder" and no intruder. **Repasar fallos** starts a new round (same `version`, the timer choice preselected) with the wrong and unanswered group ids; **Jugar otra vez** restarts with all groups; **Siguiente** opens the set with `number + 1`, or goes back to the list after `total`. The next set's id comes from the list endpoint, as in choice sort.

## R9 — Paste syntax

**Decision**: One group per non-empty line. The line is split at the **first** `|`: left = items, right = explanation (trimmed; may be empty or absent). The items are split on `,` and trimmed. A line is accepted when it has exactly 4 non-empty items and exactly one of them is wrapped in `*…*` (asterisks removed, inner text trimmed). Rejected lines are listed with the line number and reason (`count` = not 4 items, `marker` = not exactly one starred item). Accepted lines are appended after the existing rows. They are then checked by the same live validation as typed rows (length, duplicates, set size).

**Rationale**: Readable for the teacher and easy to generate. The forbidden characters (R4) guarantee every saved group can be written back in this form.

## R10 — Ordering and deletion

**Decision**: Same scheme as the other games: contiguous `display_order` 0..n-1 kept by `OddOneOutAdminService` under `pg_advisory_xact_lock(hashtextextended('odd-one-out-order', 0))`. Create appends last. `PUT /{id}/position` takes a 1-based position, clamped to 1..n, and shifts the range between. Delete compacts the positions after. A non-unique index on `display_order`.

## R11 — Errors

**Decision**: New exceptions `OddOneOutSetNotFoundException` → 404 `ODD_ONE_OUT_SET_NOT_FOUND` and `OddOneOutSetChangedException` → 409 `ODD_ONE_OUT_SET_CHANGED`, mapped in `GlobalExceptionHandler` next to the choice-sort ones. Malformed path ids → 404. Blank `version`/`groupId`/`itemId` or an unreadable body → 400 `VALIDATION_ERROR`. A `groupId` not in the set, or an `itemId` not in **that** group → 422 `VALIDATION_ERROR`. `version` = `updated_at.toString()`.

## R12 — Dev sample

**Decision**: A DEV ONLY block in `db/dev/games_seed.sql` inserts one set, "Mezcla" (topic), of 6 groups when `odd_one_out_sets` is empty. It covers meaning (perro, gato, caballo, *mesa*), gender (el mapa, el día, *la mano*, el problema), verb group (hablar, cantar, *comer*, bailar), irregular verbs (tener, *hablar*, ir, ser), spelling (*aver*, haber, hacer, hablar) and ser/estar use (ser alto, ser médico, *estar cansado*, ser de Madrid), most with explanations. Fixed UUIDs are not needed; `gen_random_uuid()` builds the ids in SQL.

## R13 — Catalog, routes, i18n, robots

**Decision**: `GameKind.ODD_ONE_OUT("odd-one-out")`. A catalog entry `{slug: "el-intruso", kind: "ODD_ONE_OUT", icon: odd-one-out.svg, keys games.oddOneOut.*}` in `lib/games.ts`. Routes `juegos_.el-intruso.tsx` and `juegos_.el-intruso_.$setId.tsx` are thin wrappers with `noindex, nofollow`, like the other games. `robots[.]txt.ts` already has `Disallow: /juegos`, which covers the new paths: verify only, no change. Strings live under `games.oddOneOut` and `admin.games.oddOneOut` in `es.ts` and `ro.ts`.
