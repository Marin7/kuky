# Feature Specification: "¿Ser o estar?" game (second kind of the two-box sorting game)

**Feature Branch**: `094-ser-estar-game`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Add a second game "¿Ser o estar?" by extending the existing "¿El o la?" game (spec 093) instead of building a new one. Both are the same two-box sorting game: items appear one at a time and the learner drags each into one of two boxes (or presses a box, or uses the keyboard). Each item is judged by the server and nothing is stored. There is a timer, a reveal at the end of the round, and "Repasar fallos". Add a `kind` to word sets (GENDER | SER_ESTAR), chosen when the set is created and never changed afterwards. The kind decides the two valid answers (EL/LA vs SER/ESTAR), the box labels, the keyboard shortcuts (←/E →/L for gender; ←/S →/E for ser/estar) and how items are validated. For SER_ESTAR an item is a Spanish sentence with exactly one gap written as "___" (e.g. "Madrid ___ en España."), up to ~120 characters, punctuation allowed. The learner only chooses ser or estar, never the conjugated form. The optional hint (≤ 40) and note (≤ 150, shown after the answer, e.g. "estar: ubicación") keep their meaning. 10–60 items per set, no duplicate sentences (compared after normalizing). Reuse the existing tables, endpoints, referee, version/409 check, countdown, mistake pause, admin ordering and paste box. Rename the neutral parts of the API and model (e.g. `article` → `choice`) as needed, since spec 093 has not been released yet. Learners see "¿Ser o estar?" as its own card in the games catalog with its own route `/juegos/ser-o-estar` (list and round pages, signed-in only, noindex, Disallow in robots.txt). Paula manages ser/estar sets in the panel's Juegos tab next to the ¿El o la? sets, with a paste format like "ser: Madrid ___ grande." / "estar: La sopa ___ fría. (temperatura)". The flying card, mistake reveal and result list must wrap longer sentences; the result list shows each sentence with the right verb filled in. Design it so later contrasts (por/para, pretérito/imperfecto) only need a new kind value."

## Overview

A fourth game joins the **Juegos** area: **¿Ser o estar?** Sentences with one gap ("Madrid ___ en España.") arrive one at a time, and the player sorts each one into the **ser** box or the **estar** box before time runs out. The player only decides which verb the gap needs, never its conjugated form.

It is **not a separate game engine**. "¿El o la?" (spec 093) and "¿Ser o estar?" are the same **two-box sorting game**: same flow (start screen with 1/2/3 minutes, fly-in, one sort per item, mistake pause, countdown for the whole round, end-of-round reveal, **Repasar fallos**, **Jugar otra vez**, **Siguiente**), same judging one item at a time with nothing stored, same protection against an edited set mid-round, same teacher management (ordering, paste box, Probar). What differs is decided by the set's **kind**, chosen when the teacher creates the set and never changed afterwards:

| | ¿El o la? (kind *gender*) | ¿Ser o estar? (kind *ser/estar*) |
|---|---|---|
| Item | a noun, 1–30 characters | a sentence with exactly one gap `___`, up to 120 characters |
| The two answers / box labels | **el** / **la** | **ser** / **estar** |
| Keyboard | ← or E = el, → or L = la | ← or S = ser, → or E = estar |
| Paste line | `el mapa`, `la cometa (juguete)` | `ser: Madrid [es] grande.`, `estar: La sopa [está] fría. (temperatura)` |
| How the answer is shown | "**el** mapa" | the sentence with the gap filled by the right verb: "La sopa **estar** fría." |

The optional **hint** (≤ 40 characters, shown with the item) and the optional **note** (≤ 150 characters, shown after the answer, e.g. "estar: temperatura, estado") keep their spec-093 meaning for both kinds. A set holds 10–60 items of its own kind.

The design is meant to grow: a later contrast (por/para, pretérito/imperfecto…) should only need a new kind — its two answers, labels, keys and item rules — plus its catalog card, with no new storage, game flow or management screens.

## Clarifications

### Session 2026-12-16

- Q: Which verb fills the gap in the mistake reveal and result list? → A: The infinitive only ("La sopa **estar** fría."), highlighted; no conjugated-form field — the teacher may put the conjugated form in the note. **Superseded** by the next answer.
- Q (changed after implementation): Which verb fills the gap? → A: The conjugated form that fits the sentence ("La sopa **está** fría."), stored per item by the teacher. The player still only chooses ser or estar.
- Q (changed again): What do the two boxes say? → A: The two conjugated forms that fit the sentence ("es" / "está"), the ser one in the left box and the estar one in the right, not "ser" / "estar". The teacher stores both per item. This supersedes the statements below that the box labels are ser/estar.
- Q: How long does the mistake reveal stay on screen for (longer) ser/estar sentences? → A: Same as "¿El o la?": about 2 seconds or until Continuar/Enter, timer running; the pause length is shared by all kinds, not set per kind.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a "¿Ser o estar?" round (Priority: P1)

A signed-in player opens a ser/estar set, picks the duration and starts. Gapped sentences fly in one at a time; the player drags each onto **ser** or **estar** (or presses a box, or uses the keys), sees right/wrong at once, sees the right verb in the sentence after a mistake, and ends with the counts and a review list of every sentence completed with its right verb.

On local and test setups a sample ser/estar set exists from the start; the live site starts with none.

**Why this priority**: Playing the new contrast is the whole point of the request.

**Independent Test**: On a local setup, open the sample ser/estar set, sort some sentences right and some wrong, let the round end, and check the counts and the review list.

**Acceptance Scenarios**:

1. **Given** the start screen of a ser/estar set, **When** it appears, **Then** it looks and works like the "¿El o la?" start screen (1, 2 or 3 minutes, 1 preselected, **Empezar**), with the game's own name.
2. **Given** a round has started, **When** the first sentence flies in, **Then** the player sees two clearly labelled boxes, **ser** and **estar**, the timer, the counts, the number of sentences left and the sentence with its gap clearly visible as a blank.
3. **Given** a sentence of up to 120 characters on a 375-pixel-wide phone, **When** it is in play, **Then** it wraps onto several lines inside its card, and the card, both boxes, the timer and the counts are all visible without scrolling.
4. **Given** a sentence in play, **When** the player drags it onto the right box, presses the right box, or presses ← / S (ser) or → / E (estar), **Then** it is marked right, the right count goes up and the next sentence flies in.
5. **Given** a sentence in play, **When** the player sorts it into the wrong box, **Then** it is marked wrong and the sentence is shown with the gap filled by the right verb (highlighted) and the teacher's note if any, for about 2 seconds or until the player continues (button or Enter); then the next sentence flies in.
6. **Given** a sentence with a hint (e.g. "temperatura"), **When** it flies in, **Then** the hint is shown with it.
7. **Given** the round ends (all sorted, or time up), **When** the result appears, **Then** it shows the right, wrong and not-sorted counts, the time used and every sentence of the round with the gap filled by its right verb, mistakes first and highlighted, each with its note; **Jugar otra vez**, **Siguiente** and (if something was missed) **Repasar fallos** work exactly as in "¿El o la?".
8. **Given** the keys shown on screen, **When** the player looks at the boxes, **Then** each box shows its own keys (← S on ser, → E on estar), and only ←, S, →, E sort a sentence; L (the "la" key of "¿El o la?") does nothing in this game.

---

### User Story 2 - "¿El o la?" keeps working exactly as before (Priority: P1)

Everything spec 093 promised for "¿El o la?" — words, el/la boxes, keys ←/E and →/L, paste lines, review list, Repasar fallos — behaves the same after the shared game learns about kinds.

**Why this priority**: The change rebuilds the shared game around kinds; a regression would break a game that is about to ship.

**Independent Test**: Play the sample "¿El o la?" set end to end and create/edit/reorder/delete a gender set as the teacher; everything matches spec 093's acceptance scenarios.

**Acceptance Scenarios**:

1. **Given** the "¿El o la?" game, **When** it is played, **Then** every acceptance scenario of spec 093 (User Stories 1–3) still holds.
2. **Given** word sets existing before this change (e.g. the dev sample), **When** the change is in place, **Then** they are gender sets and appear only in "¿El o la?".

---

### User Story 3 - Find the game in the Juegos area (Priority: P2)

The Juegos catalog shows "¿Ser o estar?" as its own card, with its own icon, one-sentence description and how-to-play, next to the other games. Opening it lists only ser/estar sets, as numbered cards in the teacher's order.

**Why this priority**: The entry point is needed to reach the game, but it reuses the existing catalog.

**Independent Test**: From the games icon in the header, open Juegos, open "¿Ser o estar?", see the sample set's card and start it.

**Acceptance Scenarios**:

1. **Given** the Juegos page, **When** it loads, **Then** "¿Ser o estar?" is listed as its own game alongside "Adivina la palabra", "La rueda de letras" and "¿El o la?".
2. **Given** ser/estar and gender sets exist, **When** the player opens "¿Ser o estar?", **Then** only ser/estar sets are listed, numbered from 1 ("Lista 1", "Lista 2"…) in the teacher's order, each showing its optional topic and its number of sentences — never a sentence or an answer; "¿El o la?" likewise lists only gender sets.
3. **Given** no ser/estar set exists, **When** the player opens the game, **Then** a friendly "no lists yet" message is shown.
4. **Given** a finished round, **When** the player presses **Siguiente**, **Then** the next ser/estar set opens at its start screen; after the last one, the list.
5. **Given** a gender set's address typed under the ser/estar game (or the other way round), **When** it is opened, **Then** it is treated as a set that does not exist.
6. **Given** a signed-out visitor, **When** they open any address of the game, **Then** they get the Juegos sign-in invitation and no sentence or answer.
7. **Given** a search engine, **When** it visits the game's pages, **Then** they are marked not to be indexed and are excluded from crawling, like the rest of the Juegos area.

---

### User Story 4 - Teacher manages ser/estar sets (Priority: P2)

In the panel's **Juegos** tab, next to the "¿El o la?" sets, the teacher manages "¿Ser o estar?" sets: creates one with an optional topic, adds sentences one by one (sentence, ser/estar, optional hint, optional note) or pastes many lines at once, edits, reorders, deletes and plays them with **Probar**.

**Why this priority**: Turns the game into teaching material; it can be built and shown with the sample set first.

**Independent Test**: As the teacher, create a ser/estar set by pasting ten lines like "ser: Madrid ___ grande." / "estar: La sopa ___ fría. (temperatura)", add a note to one, save, see it at the end of the public ser/estar list (and not in ¿El o la?), play it, move it to the top, then delete it.

**Acceptance Scenarios**:

1. **Given** the Juegos tab, **When** the teacher opens it, **Then** "¿Ser o estar?" sets are managed in their own section next to "¿El o la?" sets, each section with its own list and order.
2. **Given** the teacher creating a ser/estar set, **When** the editor opens, **Then** each row has the sentence, a **ser** / **estar** choice, an optional hint and an optional note; the set's kind is fixed by the section it was created in and cannot be changed later.
3. **Given** the paste box of a ser/estar set, **When** the teacher pastes lines such as "ser: Madrid ___ grande.", "ESTAR:La sopa ___ fría. (temperatura)", "  estar :  Yo ___ cansado. ", **Then** each becomes a row with the right verb, the sentence and the hint taken from a trailing "(…)" (case and extra spaces ignored); lines without a "ser:" / "estar:" prefix, or whose sentence does not have exactly one gap, are pointed out and not added.
4. **Given** a sentence with no gap, two gaps, or more than 120 characters, **When** the teacher tries to save, **Then** the row is pointed out with the reason and nothing is saved.
5. **Given** two rows with the same sentence (case, accents and extra spaces ignored) and the same hint, **When** the teacher tries to save, **Then** the duplicates are pointed out and nothing is saved.
6. **Given** a set with fewer than 10 or more than 60 sentences, **When** the teacher tries to save, **Then** they are told the allowed range and the current count.
7. **Given** a saved ser/estar set, **When** the teacher moves it up, down or to a position, **Then** only the ser/estar list order changes; the "¿El o la?" order is untouched.
8. **Given** anyone who is not the teacher, **When** they try to create, edit, reorder or delete a set, **Then** they are refused.
9. **Given** an attempt to change an existing set's kind (by any means), **When** it is saved, **Then** it is refused and the kind stays as created.

---

### Edge Cases

- **Gap written with more or fewer underscores**: two underscores or fewer are not a gap; a run of three or more underscores counts as **one** gap and is shown as the standard blank. Any other underscore in the sentence is not allowed.
- **Gap at the start or end of the sentence** ("___ las tres." / "La fiesta ___"): allowed.
- **Sentence where both verbs are grammatical with different meanings** ("Juan ___ aburrido": es/está): allowed — the hint says which meaning is meant ("se aburre"), and the same sentence may appear twice only with different hints.
- **Sentence that already contains a form of ser/estar elsewhere**: allowed; only the gap is judged.
- **Long sentence plus long note after a mistake**: the reveal still lasts about 2 seconds (or until Continuar/Enter), like "¿El o la?"; the full sentence and note are always available again in the result list.
- **Very long sentence with long words** (up to 120 characters): wraps inside the card, the mistake reveal and the result list; never hides the boxes or the timer.
- **Punctuation, ¿¡ marks, quotes, numbers**: allowed in sentences; line breaks and control characters are not.
- **Pasting gender lines ("el mapa") into a ser/estar set, or ser/estar lines into a gender set**: those lines are pointed out as not recognized and not added.
- **Teacher edits or deletes a set mid-round, or between a round and its Repasar fallos**: same as spec 093 — "Esta lista ha cambiado" / "Esta lista ya no existe".
- **Answer sent for the other game's choices** (e.g. "el" for a ser/estar sentence, by a hand-made request): refused as invalid; nothing counted.
- **Screen readers**: the gap is announced as a blank ("hueco"), not read as underscores.
- All other spec-093 edge cases (double tap, drop outside the boxes, reload, tab switch, connection drop, session expiry, set too big for the time) apply unchanged.

## Requirements *(mandatory)*

### Functional Requirements

**Kinds of set**

- **FR-001**: Every set of the two-box sorting game MUST have a **kind**, chosen when it is created and never changed afterwards; today the kinds are *gender* ("¿El o la?") and *ser/estar* ("¿Ser o estar?").
- **FR-002**: The kind MUST determine: the two valid answers, the two box labels, the keyboard shortcuts of each box, the rules an item must meet, the paste-line format, and how an item is shown completed with its answer.
- **FR-003**: Adding a further kind later (e.g. por/para, pretérito/imperfecto) MUST only require defining that kind's answers, labels, keys, item rules, paste format and catalog card, plus adding the kind to the list of allowed values; the game flow, judging, version check, timer, result screen, ordering and management screens MUST be reused unchanged.
- **FR-004**: Sets existing before this change MUST become *gender* sets, and "¿El o la?" MUST behave exactly as specified in spec 093.
- **FR-005**: The shared data and messages of the game MUST use kind-neutral names for the item's answer (a "choice" rather than an "article"), since spec 093 has not been released.

**Game rules for ser/estar** (everything not listed is as in spec 093 FR-005–FR-015)

- **FR-006**: The two answers MUST be **ser** and **estar**; the boxes MUST be labelled "ser" (left) and "estar" (right); keyboard shortcuts MUST be ← or S for ser and → or E for estar, shown on the boxes.
- **FR-007**: The item in play MUST be the sentence with its gap shown as a visible blank, plus its hint if any; nothing on the screen or in the data sent before the sort may reveal the answer.
- **FR-008**: Answers sent to the game MUST be judged against the set's own kind: an answer that is not one of the kind's two choices MUST be refused as invalid and not counted.
- **FR-009**: After a wrong sort, the mistake reveal MUST show the sentence with the gap filled by the item's conjugated verb form (visually highlighted) and the teacher's note if any; at the end of the round, the result list MUST show every sentence completed the same way.
- **FR-010**: The flying card, the mistake reveal and the result list MUST wrap sentences of up to 120 characters onto several lines without clipping, and on a 375-pixel-wide phone the card in play, both boxes, the timer and the counts MUST fit without scrolling.

**Place in the Juegos area**

- **FR-011**: The Juegos catalog MUST list "¿Ser o estar?" as its own game with its own icon, one-sentence description and how-to-play summary.
- **FR-012**: The game MUST have its own pages at `/juegos/ser-o-estar` (list of sets) and one page per set (round), with the same access rules as the rest of the Juegos area (signed-in accounts of any role; signed-out visitors get the sign-in invitation), not indexed by search engines and excluded from crawling.
- **FR-013**: Each game MUST list and open only sets of its own kind, numbered from 1 within that game in the teacher's order; a set of another kind opened through a game's address MUST be treated as not existing.

**Sets (teacher)**

- **FR-014**: The panel's Juegos tab MUST offer "¿Ser o estar?" sets next to "¿El o la?" sets, with the same management: create, edit, delete with confirmation, move up/down/to a position, and **Probar**. Each kind MUST have its own independent order.
- **FR-015**: A ser/estar set MUST have an optional topic (plain text, up to 60 characters) and **10 to 60** sentences.
- **FR-016**: Each ser/estar item MUST have: a sentence (plain text, at most 120 characters after trimming and collapsing spaces, at least one letter besides the gap, **exactly one** gap written as three or more underscores and stored as "___", no other underscores, no line breaks; kept in the teacher's capitalization and punctuation), the answer **ser** or **estar**, an optional hint (plain text, up to 40 characters) and an optional note (plain text, up to 150 characters).
- **FR-017**: Within a set, two items MUST NOT have the same sentence and the same hint (case, accents and extra spaces ignored); duplicates MUST be pointed out and block saving.
- **FR-018**: The teacher MUST be able to add many sentences at once by pasting lines of the form `ser: <sentence>` / `estar: <sentence>`, optionally ending in `(<hint>)`; the prefix is case-insensitive and spaces around it are ignored; unrecognized or invalid lines MUST be pointed out and not added.
- **FR-019**: Invalid rows MUST be pointed out row by row, with the reason, before saving and MUST block saving; the same rules MUST be enforced when the set is saved, whatever sends it.
- **FR-020**: There MUST be no limit on the number of sets of either kind.
- **FR-021**: On local and test setups only, a sample ser/estar set MUST exist from the start (with at least one sentence carrying a hint and one carrying a note); the live site MUST start with no ser/estar sets.

**Presentation**

- **FR-022**: The game MUST follow the site's look and the spec-093 presentation rules (touch, mouse and keyboard; reduced motion; right/wrong not by colour alone; announcements for screen readers), with the gap announced as a blank and the completed sentence announced after each sort.
- **FR-023**: Game screens MUST follow the site's language switching like the rest of the Juegos area; sentences, hints and notes stay as the teacher wrote them; "ser" and "estar" are always shown as such.

### Key Entities

- **Two-box sorting game**: the shared rules (fly-in, one sort per item, countdown, mistake pause, reveal, Repasar fallos) — fixed by the site, not edited by the teacher.
- **Kind**: what a set trains — today *gender* or *ser/estar*. Defines the two answers, box labels, keys, item rules, paste format and how a completed item is shown. Each kind is presented to learners as its own game in the catalog.
- **Set (instance)**: kind (fixed at creation), optional topic, position within its kind's list, and 10–60 items.
- **Item**: within a set — its text (a noun for gender, a gapped sentence for ser/estar), its right choice, an optional hint and an optional note.
- **Round in progress**: as in spec 093; exists only on the player's screen, never stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in player reaches a playable ser/estar set from the home page in at most 4 clicks.
- **SC-002**: In testing, at least 9 out of 10 people sort their first sentence within 15 seconds of starting, without help.
- **SC-003**: Each sort gives visible feedback in under half a second; after a right sort the next sentence is in play within half a second.
- **SC-004**: On a 375-pixel-wide phone, a 120-character sentence, both boxes, the timer and the counts are visible and usable without scrolling.
- **SC-005**: The game's screens and data never show an item's answer before the player has sorted it or the round has ended — for both kinds.
- **SC-006**: Every spec-093 acceptance scenario for "¿El o la?" still passes after the change.
- **SC-007**: The teacher can create a set of 20 sentences by pasting a list in under 3 minutes, with every invalid line pointed out with its reason.
- **SC-008**: Adding a third contrast later needs no new table, column, game screens or management screens — only the new kind's definitions, one new allowed value and its catalog card (checked at planning time against the design).

## Assumptions

- **Name and address**: "¿Ser o estar?" at `/juegos/ser-o-estar`, as requested.
- **Conjugated forms**: each ser/estar item stores both forms (`serForm`, `estarForm`; letters and spaces, ≤ 30, both required). They label the two boxes and are sent with the item; which one is right is not. The completed sentence shows the right one. The paste line gives both in brackets where the gap goes, ser first: `[es|está]`.
- **Gap notation**: three or more underscores in a row count as the gap and are normalized to "___"; exactly one gap per sentence.
- **120-character limit** for sentences (the "~120" of the request), counted after trimming and collapsing spaces.
- **Sentence comparison for duplicates** ignores case, accents and extra spaces (not punctuation), together with the hint — the same rule spirit as spec 093.
- **Capitalization kept**: unlike gender nouns (stored lower-case), sentences keep the teacher's capitalization and punctuation.
- **Separate lists and order per kind**: each game shows only its own sets, numbered from 1, and the teacher orders each kind independently.
- **Kind chosen by the panel section**: the teacher does not pick a kind from a dropdown; creating a set in the "¿Ser o estar?" section makes a ser/estar set.
- **Paste box does not import notes**, as in spec 093; notes are added per row.
- **Timer, durations, mistake pause, no-retry, no stored scores, no pause, protection "from the game, not from hand-made requests"**: all as in spec 093.
- **Not yet released**: spec 093 has not shipped, so its names and messages can be made kind-neutral without any compatibility path; only the dev sample set exists and becomes a gender set.
- Relies on the Juegos area (spec 091), its access rules, header icon, sign-in gate and admin **Juegos** tab, and on everything built for spec 093.
