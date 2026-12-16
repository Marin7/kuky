# Feature Specification: Odd-one-out game ("El intruso")

**Feature Branch**: `095-odd-one-out-game`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Add a fifth game "El intruso" (odd one out) to the games section, built like the existing games (spec 091 Adivina la palabra, spec 092 La rueda de letras, spec 093 ¿El o la?): the game's rules are code, only its instances are data authored by Paula, the server judges answers and stores nothing per round, and the answer never reaches the player before they have answered. Content: a "set" has an optional topic (≤ 60) and 5–30 groups in the teacher's order; each group has 4 items (Spanish words or short phrases, 1–40 chars, plain text, the teacher's accents kept), exactly one of them marked as the intruder, and an optional explanation (≤ 200) shown after the answer (e.g. "perro, gato, caballo, mesa" → "La mesa no es un animal."). Groups can test meaning (categories), grammar (gender, verb group, irregular verbs, ser/estar use), spelling or false friends; no two items in a group may be the same after folding accents, and group/item ids are kept across edits. Playing: the list page shows numbered set cards ("Lista N", topic, group count, never an item's role). A round shows one group at a time with its 4 items in a client-side shuffled order (the server's start response never says which is the intruder). The player picks one by click, tap or keys 1–4. The server judges each pick with POST /api/v1/games/odd-one-out/sets/{id}/pick {version, groupId, itemId} → {correct, intruderId, explanation}. The right answer and explanation then show until Continuar/Enter (or ~2 s on a right answer). Unknown group/item → 422, bad body → 400, set edited since the round started (version = updated_at) → 409 ODD_ONE_OUT_SET_CHANGED (the page offers a new round), missing set → 404 ODD_ONE_OUT_SET_NOT_FOUND. Client-only: shuffle of groups and items, optional timer for the whole round (none / 2 / 3 / 5 min, deadline-based like useCountdown), score and counts, a result list of every group with the intruder highlighted and its explanation, "Repasar fallos" (a new round of the wrong + unanswered groups), "Jugar otra vez" and "Siguiente" (the next set; after the last, back to the list). Access: under /api/v1/games/** (authenticated, any role); signed-out visitors see the sign-in invitation (GamesSignInGate). Routes /juegos/el-intruso and /juegos/el-intruso/{id}, noindex and Disallow in robots.txt, a new card in the games catalog. Admin: teacher-only /api/v1/admin/games/odd-one-out/sets (list/get/create/edit/delete, PUT /{id}/position = move to a 1-based position under a pg advisory lock, delete compacts), managed in the panel's Juegos tab next to the other games with live validation, move up/down or to a position, delete with confirm, and Probar to play it. The form has one row per group (4 item fields, a radio for the intruder, explanation) plus a paste box where each line is a group with the intruder marked by asterisks, e.g. "perro, gato, *mesa*, caballo | La mesa no es un animal." Pure rules class OddOneOutRules (unit-tested) with the limits mirrored in lib/oddOneOut.ts (keep identical). New Flyway migration with an odd_one_out_sets table (topic, groups JSONB, contiguous display_order, created_at/updated_at); production starts empty, and a sample set goes into the dev-only db/dev/games_seed.sql. Accessible: items are real buttons, right/wrong is shown with colour and an icon, the result is announced via aria-live, and reduced motion is respected."

## Overview

A fifth game joins the **Juegos** area (spec 091), next to "Adivina la palabra", "La rueda de letras", "¿El o la?" and "¿Ser o estar?". **El intruso** is an odd-one-out game: the player sees four words or short phrases, three of which belong together, and picks the one that does not — the **intruder**. For example, in *perro, gato, caballo, mesa* the intruder is *mesa*, because "La mesa no es un animal."

As with every game on the site (spec 091), the **rules are fixed by the site** and the teacher only creates **instances**: here, an instance is a **set** — an ordered list of groups, each of four items with exactly one marked as the intruder and an optional explanation shown after the answer. The same simple mechanic lets the teacher train very different things: meaning (categories), grammar (gender, verb group, irregular verbs, uses of ser/estar), spelling, or false friends between Spanish and Romanian.

Rules (decided here, see Assumptions for the reasoning):

- A round uses every group of the chosen set, **one group at a time**, with both the groups and the four items of each group in a new random order every round.
- The player picks one item by clicking or tapping it, or with the keys **1–4** (each item shows its number).
- The site judges the pick. Then the intruder is shown, with the teacher's explanation if there is one. After a **wrong** pick this stays until the player presses **Continuar** (or Enter); after a **right** pick the game moves on by itself after about 2 seconds (or at once with Continuar/Enter).
- Each group is answered only once per round — no retry.
- An optional countdown covers the **whole round**: before starting the player picks **none, 2, 3 or 5 minutes** (none preselected). When it runs out, every group not answered yet counts as not answered.
- The round ends when every group has been answered or the time is up; there is no way to end it early, and leaving the page abandons it. The result shows the right, wrong and not-answered counts, the time used, and every group — answered ones with the intruder highlighted and the explanation, unanswered ones marked "Sin responder" without their answer. **Repasar fallos** then replays just the groups that were wrong or not answered.

## Clarifications

### Session 2026-12-16

- Q: How does the result list show groups that were never answered (time up)? → A: No end-of-round reveal: those groups are listed as "Sin responder" with their four items but without the intruder or explanation; only answered groups show them.
- Q: Is there a **Terminar** button to end a round early? → A: No. A round ends only when every group is answered or the time is up; leaving the page abandons it.
- Q: May items contain the paste-format characters (comma, asterisk, vertical bar)? → A: No — items may not contain `,` `*` or `|`, whether typed in the form or pasted; the explanation may contain anything except line breaks.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a round (Priority: P1)

A signed-in player opens a set, optionally picks a time limit, and goes through its groups one by one, picking the intruder in each, seeing right/wrong feedback with the teacher's explanation, and ends with a score and a review of every group.

On local and test setups a sample set exists from the start, so the game can be seen and tested before the teacher creates one; the live site starts with no sets.

**Why this priority**: The game itself is the whole request; everything else only matters once it can be played.

**Independent Test**: On a local setup, open the sample set, answer some groups right and some wrong, finish the round, and check the score and the review list.

**Acceptance Scenarios**:

1. **Given** the start screen of a set, **When** it appears, **Then** it shows the set's number, topic (if any) and group count, lets the player choose no time limit, 2, 3 or 5 minutes (no limit preselected) and press **Empezar**.
2. **Given** a started round, **When** a group is shown, **Then** the player sees its four items as four clearly separate, numbered choices (1–4), the progress ("Grupo 3 de 12"), the right and wrong counts and, if a time limit was chosen, the remaining time — and nothing that tells which item is the intruder.
3. **Given** a group on screen, **When** the player picks the intruder (click, tap or its number key), **Then** that item is marked right with colour and an icon, the right count goes up by one, the teacher's explanation (if any) is shown, and after about 2 seconds — or at once with **Continuar** or Enter — the next group appears.
4. **Given** a group on screen, **When** the player picks an item that is not the intruder, **Then** the picked item is marked wrong, the real intruder is marked right, the wrong count goes up by one, the explanation (if any) is shown, and the game waits until the player presses **Continuar** or Enter.
5. **Given** a group just answered, **When** the player clicks another item or presses another number key, **Then** nothing changes — each group is answered once.
6. **Given** the same set played twice, **When** the second round starts, **Then** the groups come in a different order and the items of each group are in a different arrangement.
7. **Given** the last group of the round, **When** the player answers it and continues, **Then** the round ends and the result is shown.
8. **Given** a round with a time limit, **When** the time runs out, **Then** picking stops at once, the group on screen and every group not yet shown count as not answered, and the result is shown.
9. **Given** a round in progress, **When** the player looks for a way to stop early, **Then** there is none: the round ends only when every group is answered or the time is up; leaving or reloading the page abandons it without a result.
10. **Given** the result screen, **When** it appears, **Then** it shows the right, wrong and not-answered counts, the time used, and every group of the round with its four items — answered groups with the intruder highlighted, the item the player picked when it was wrong, and the explanation; not-answered groups marked "Sin responder" without the intruder or explanation — wrong and not-answered groups first.
11. **Given** a result with at least one wrong or not-answered group, **When** the player chooses **Repasar fallos**, **Then** a new round starts with only those groups, in a new random order, with the time limit chosen on its start screen (last choice preselected); its result again offers **Repasar fallos** if anything was missed.
12. **Given** a round where every group was answered right, **When** the result is shown, **Then** **Repasar fallos** is not offered.
13. **Given** a finished round, **When** the player chooses **Jugar otra vez**, **Then** the whole set starts over in a new random order.
14. **Given** a phone-sized touch screen, **When** the game is played, **Then** the four items, the progress, the counts and the timer fit without horizontal scrolling and each item is easy to tap.

---

### User Story 2 - Find the game in the Juegos area (Priority: P2)

On the Juegos page the new game appears next to the other games with its icon, one-sentence description and short "how to play". Opening it lists the teacher's sets as numbered cards in the teacher's order.

**Why this priority**: Without an entry point the game cannot be found; the Juegos area already exists, so this is small.

**Independent Test**: From the games icon in the header, open Juegos, open "El intruso", see the sample set's card and start it.

**Acceptance Scenarios**:

1. **Given** the Juegos page, **When** it loads, **Then** all five games are listed, each with its icon, name, description and how-to-play summary.
2. **Given** several sets, **When** the player opens the game, **Then** the sets are listed as numbered cards ("Lista 1", "Lista 2"…) showing the topic (if the teacher gave one) and the number of groups — never an item or which one is the intruder.
3. **Given** a finished round, **When** the player presses **Siguiente**, **Then** the next set of the list opens at its start screen; after the last set it returns to the list.
4. **Given** no set exists, **When** the player opens the game, **Then** a friendly "no lists yet" message is shown.
5. **Given** a signed-out visitor, **When** they open the game or any of its addresses, **Then** they get the same sign-in invitation as the rest of the Juegos area (which brings them back after signing in) and no item, intruder or explanation.
6. **Given** a search engine, **When** it visits the game's pages, **Then** they are marked not to be indexed and excluded from crawling, like the other game pages.

---

### User Story 3 - Teacher manages sets (Priority: P3)

In the admin panel's **Juegos** tab, the teacher chooses the new game and manages its sets: creates a set with an optional topic, adds groups one by one (four items, which one is the intruder, optional explanation) or pastes many lines at once; edits, reorders and deletes sets; and plays any saved set.

**Why this priority**: This turns the game into teaching material, but the game can be built and shown with the sample set first.

**Independent Test**: As the teacher, create a set by pasting five lines such as "perro, gato, *mesa*, caballo | La mesa no es un animal.", save, see it at the end of the public list, play it with **Probar**, move it to the top, then delete it.

**Acceptance Scenarios**:

1. **Given** the teacher creating a set, **When** the editor opens, **Then** they can enter an optional topic and add group rows, each with four item fields, a choice of which item is the intruder, and an optional explanation; rows can be removed.
2. **Given** the paste box, **When** the teacher pastes lines such as "perro, gato, *mesa*, caballo | La mesa no es un animal." or "  ser ,estar, *haber*,  ir " (no explanation), **Then** each becomes a group row with the starred item as the intruder, extra spaces removed, added after the existing rows.
3. **Given** a pasted line without exactly four items, or without exactly one starred item, **When** the teacher pastes it, **Then** that line is pointed out with the reason and not added; the valid lines are still added.
4. **Given** a group with two items that are the same once case, accents and extra spaces are ignored (e.g. "Café" and "cafe"), **When** the teacher tries to save, **Then** the duplicate is pointed out and nothing is saved.
5. **Given** a group with an empty item, an item over 40 characters, no intruder chosen, or an explanation over 200 characters, **When** the teacher edits it, **Then** the problem is pointed out on that row as they type, and saving is blocked.
6. **Given** a set with fewer than 5 groups or more than 30, **When** the teacher tries to save, **Then** they are told the allowed range and how many groups there are.
7. **Given** a saved set, **When** the teacher edits it, **Then** players starting a new round get the new version, and a player in the middle of a round is told the set has changed.
8. **Given** several sets, **When** the teacher moves one up, down or to a position, **Then** the public list follows the new order.
9. **Given** a set, **When** the teacher deletes it after confirming, **Then** it disappears from the public list and the remaining sets close the gap.
10. **Given** a saved set, **When** the teacher presses **Probar**, **Then** they play it exactly as a player would.
11. **Given** anyone who is not the teacher, **When** they try to create, edit, reorder or delete a set, **Then** they are refused.

---

### Edge Cases

- **Items with capitals, accents or ñ** ("Ñandú", "Perú", "estar"): shown exactly as the teacher wrote them. For the duplicate check, accented vowels count as their plain letter (á = a, ü = u) but **ñ stays different from n** ("año" and "ano" are not duplicates).
- **Spelling groups** ("haber, aver, a ver, *aber*"): allowed — items that differ only by spaces or letters are different items; only items that are identical after ignoring case, accents and extra spaces are duplicates.
- **Grammar groups** (e.g. "el mapa, el día, *la mano*, el problema"): the item text may include articles or other short words; the game only knows which item is the intruder, never why — the explanation says why.
- **Two items that could both be argued to be intruders**: the game accepts only the one the teacher marked; the explanation is the place to say which property counts.
- **Picking twice quickly** (double tap, click then key): counts once.
- **Pressing a number key while the answer is being shown**: ignored; Enter continues.
- **Reloading the page or leaving mid-round**: the round is lost and starts over at the start screen; nothing is stored.
- **Switching to another tab during a timed round**: the time keeps running.
- **Teacher edits or deletes a set while someone is playing it** (also between a round and its **Repasar fallos**): the player's next pick is refused and they are told "Esta lista ha cambiado" (with **Jugar otra vez**) or "Esta lista ya no existe" (with a link back to the list).
- **Connection drops while picking**: the group stays in play and is not counted; a short "No se pudo comprobar, inténtalo de nuevo" message appears and the player can pick again. The time keeps running.
- **Session expires mid-round**: the next pick is refused and the player is asked to sign in again; the round starts over afterwards.
- **Review round with very few groups** (even one): allowed; it ends as soon as they are answered.
- **Set too big for the time chosen** (30 groups in 2 minutes): normal — the round ends with groups not answered, and the result says how many.
- **Very long items or explanations**: wrap inside their area; never push the items or Continuar out of reach.
- **Account without student access** (role user): plays exactly like a student.
- **Teacher pastes a line containing a "|" inside the explanation**: everything after the first "|" is the explanation.

## Requirements *(mandatory)*

### Functional Requirements

**Place in the Juegos area**

- **FR-001**: The Juegos area MUST list the new game "El intruso" next to the existing games, with its own icon, one-sentence description and how-to-play summary. Its pages live at `/juegos/el-intruso` (list) and `/juegos/el-intruso/{set}` (one set), as requested.
- **FR-002**: Access MUST follow the rest of the Juegos area (spec 091): listing and playing sets only for signed-in accounts of any role; signed-out visitors get the sign-in invitation and MUST NOT be able to obtain any item, intruder, explanation or pick result.
- **FR-003**: Sets MUST be shown to players in the teacher's order as numbered cards ("Lista N") showing only the optional topic and the number of groups.
- **FR-004**: After a round, **Siguiente** MUST open the next set of the list, or return to the list after the last one.
- **FR-005**: The game's pages MUST be excluded from search engines, like the other game pages.

**Game rules (fixed by the site)**

- **FR-006**: A round MUST use every group of the set exactly once (a review round: every group it was given, see FR-014), one group at a time, with the order of the groups and the order of each group's four items chosen at random every round.
- **FR-007**: Each item MUST be a separate, numbered choice (1–4); the player MUST be able to pick by click/tap or with the number keys 1–4.
- **FR-008**: The site MUST judge each pick and answer whether it was right, which item is the intruder and the teacher's explanation (if any). A group MUST be answered only once per round.
- **FR-009**: After a right pick the game MUST mark the item right, show the explanation if any, and move on after about 2 seconds or at once on **Continuar**/Enter. After a wrong pick it MUST mark the picked item wrong and the intruder right, show the explanation if any, and wait for **Continuar**/Enter. Right and wrong MUST be shown with colour **and** an icon.
- **FR-010**: During play the game MUST show the progress (group N of M), the right and wrong counts and, when a time limit was chosen, the remaining time.
- **FR-011**: Before a round the player MUST be able to choose no time limit or a countdown of **2, 3 or 5 minutes** for the whole round (no limit preselected). The countdown MUST start with the first group, keep running while an answer is shown or the tab is hidden, and change look in its last 10 seconds. Every group not answered when time is up MUST count as not answered.
- **FR-012**: The round MUST end only when every group has been answered or when time is up; there MUST be no button to end it early (leaving the page abandons it). No pick is accepted after the end.
- **FR-013**: The result MUST show the right, wrong and not-answered counts, the time used, and every group of the round with its four items — for answered groups the intruder highlighted, the player's wrong pick marked and the explanation; not-answered groups marked "Sin responder" without their intruder or explanation — wrong and not-answered groups first; then offer **Jugar otra vez**, **Siguiente** and, when at least one group was wrong or not answered, **Repasar fallos**.
- **FR-014**: **Repasar fallos** MUST start a review round with only the wrong and not-answered groups of the round just finished, in a new random order, under the same rules, with the time limit picked on its start screen (last choice preselected). **Jugar otra vez** always restarts with the whole set.
- **FR-015**: Which item of a group is the intruder, and its explanation, MUST NOT be obtainable by the player before they have answered that group — not from the page nor from its data. Groups not answered in a round are never revealed, not even when the round ends; the only way to learn their intruder is to answer them (e.g. in **Repasar fallos**).
- **FR-016**: A round MUST always be played against one version of the set; if the teacher edits or deletes the set during a round, the player's next pick MUST be refused with an explanation and a way to start over or go back to the list.
- **FR-017**: A pick that names a group or item not in the set MUST be refused as invalid; nothing else changes.
- **FR-018**: Nothing about a player's rounds MUST be stored: no scores, history or ranking; reloading starts over.

**Sets (teacher)**

- **FR-019**: Only the teacher MUST be able to list, open, create, edit, reorder (up, down, to a position) and delete sets from the admin panel's **Juegos** tab, and MUST be able to play any saved set from there (**Probar**). Deleting MUST ask for confirmation and close the gap in the order.
- **FR-020**: A set MUST have an optional topic (plain text, up to 60 characters) and **5 to 30** groups, kept in the teacher's order.
- **FR-021**: Each group MUST have exactly **4** items and exactly **one** of them marked as the intruder, plus an optional explanation (plain text, up to 200 characters).
- **FR-022**: Each item MUST be plain text of 1 to 40 characters, kept with the teacher's capitals and accents (extra spaces trimmed and collapsed). Items MUST NOT contain a comma, an asterisk or a vertical bar (in the form or the paste box), so that every group can be written as a paste line; such an item is pointed out and blocks saving. The explanation may contain any character except a line break.
- **FR-023**: Within a group, no two items may be the same once case, accents and extra spaces are ignored (ñ is not the same as n); duplicates MUST be pointed out and block saving.
- **FR-024**: The teacher MUST be able to add many groups at once by pasting lines of the form "item, item, *intruder*, item | explanation" (the explanation part optional; the intruder in any position). Lines without exactly four items or exactly one starred item MUST be pointed out with the reason and not added; valid lines are added after the existing rows.
- **FR-025**: Invalid rows MUST be pointed out row by row as the teacher types, and block saving; the site MUST check the same rules again when saving.
- **FR-026**: A group, and each of its items, MUST keep its identity when the teacher edits the set (so editing a word does not make it a different item).
- **FR-027**: There MUST be no limit on the number of sets. A saved set is visible to players at once (no draft state).
- **FR-028**: On local and test setups only, a sample set MUST exist from the start (with groups of different kinds — meaning, grammar, spelling — and at least one explanation); the live site MUST start with no sets.

**Presentation and accessibility**

- **FR-029**: The game MUST follow the site's look, give immediate visual feedback on each pick, and be fully usable on phones, tablets and desktops, with touch, mouse and keyboard.
- **FR-030**: Items MUST be real buttons reachable by keyboard; the result of each pick, the explanation and the end of the round MUST be announced to screen readers; the remaining time is announced at sensible intervals, not every second; animations are skipped for players who prefer reduced motion.
- **FR-031**: Game screens MUST follow the site's language switching like the rest of the Juegos area; items and explanations stay as the teacher wrote them.

### Key Entities

- **Game "El intruso"**: defined by the site — name, icon, description, how-to-play, fixed rules (random order, one pick per group, optional timer, feedback). Not edited by the teacher.
- **Set (instance)**: an optional topic, its position in the list, its groups in order, and when it was last changed. Created and managed by the teacher.
- **Group**: four items, which one is the intruder, and an optional explanation. Keeps its identity across edits.
- **Item**: a word or short phrase within a group. Keeps its identity across edits.
- **Round in progress**: one attempt by a player at a set — the order of groups and items, the picks so far, the counts and the timer. Exists only while the player plays; never stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in player reaches a playable set from the home page in at most 4 clicks.
- **SC-002**: In testing, at least 9 out of 10 people answer their first group within 15 seconds of starting, without help.
- **SC-003**: Each pick gives visible feedback in under half a second.
- **SC-004**: On a 375-pixel-wide phone, the four items, the progress, the counts and the timer are visible and usable without horizontal scrolling.
- **SC-005**: The game's screens and data never reveal a group's intruder or explanation before the player has answered that group — not even after the round has ended.
- **SC-006**: A timed round ends within 1 second of its time running out.
- **SC-007**: The teacher can create a set of 10 groups by pasting a list in under 3 minutes, with every invalid line pointed out.
- **SC-008**: A round can be played from start to result using only the keyboard.

## Assumptions

- **Name**: "El intruso", as in the request; the description and how-to-play are the site's own.
- **Exactly four items per group**: a fixed shape keeps the screen, the number keys and the paste format simple; groups of three or five are out of scope.
- **One pick per group, intruder shown after a mistake**, like the other games' mistake reveal: the score stays meaningful and every mistake becomes a learning moment.
- **Wrong picks wait for Continuar, right ones move on after about 2 seconds**: after a mistake the player needs time to read the explanation; after a right pick a short pause is enough (as requested).
- **Timer optional, no limit preselected** (like La rueda de letras): the game is about thinking about why an item does not fit, not speed; the options are none, 2, 3 and 5 minutes as requested.
- **No Terminar** (confirmed in Clarifications): unlike La rueda de letras, a round cannot be ended early; a player who wants out leaves the page, and one who wants a shorter round picks a time limit.
- **No end-of-round reveal** (confirmed in Clarifications): the only way the site gives out an intruder is by judging a pick of that group, so a round that runs out of time never reveals the remaining answers; unanswered groups stay unanswered in the result and come back in **Repasar fallos**.
- **Answers are protected from the game, not from hand-made requests**: a player who sends picks by hand can learn intruders one group at a time — that counts as playing.
- **Duplicate rule** folds accented vowels but keeps ñ distinct from n, as in the other games.
- **Items may not contain commas, asterisks or vertical bars** (confirmed in Clarifications) so that every group can be pasted; the explanation may contain anything except line breaks.
- **Set size 5–30 groups**: enough for a meaningful round, short enough to finish in a few minutes.
- **No scores stored**, no leaderboard, no progress tracking — like the other games.
- **No pause** in a timed round.
- **No draft state** for sets: a saved set is visible to players at once, consistent with spec 091.
- Sets belong to the game as a whole, not to a course level, unit or lesson.
- Relies on the Juegos area, its access rules, sign-in invitation, header icon and admin **Juegos** tab from spec 091.
