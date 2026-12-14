# Feature Specification: Letter-wheel word game ("La rueda de letras")

**Feature Branch**: `092-pasapalabra-game`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Create the game "Pasapalabra". A famous Spanish TV game where the student will have like a wheel with all the letters. Each letter has a description of a hidden word. The player will have to type in all the words one by one. If they don't know a word, they can skip it by clicking the pasapalabra button, but the wheel will come back to that letter eventually. The purpose is to get as many words as possible. Let's add an optional timer as well"

## Overview

A second game joins the **Juegos** area created by spec 091, next to "Adivina la palabra". It is an **alphabet-wheel word quiz**: the letters of the Spanish alphabet are laid out in a circle, each letter hides a word, and each word has a clue. The player goes round the wheel answering one letter at a time, may **skip** a letter and come back to it on a later lap, and tries to get as many words right as possible — optionally against the clock.

The game is the site's own: it takes the well-known classroom mechanic (an alphabet ring of definitions) but uses its own name — **"La rueda de letras"** — its own look in the site's style, and a plain **"Pasar"** skip button; it does not reuse a TV show's name, branding, music or visuals (see Assumptions).

As with every game on the site (spec 091), the **rules are fixed by the site** and the teacher only creates **instances**: here, an instance is one **wheel** — a set of letters, each with its hidden word, its clue and whether the word *starts with* or *contains* that letter.

Rules (decided here, see Assumptions for the reasoning):

- The wheel shows its letters in play (at least 10 of the 27, chosen by the teacher) in alphabetical order (A … N, Ñ, O … Z). One letter at a time is **active**; its clue is shown with the hint "Empieza por X" or "Contiene la X".
- The player types the word and confirms it. A **right** answer turns the letter green, a **wrong** answer turns it red and briefly shows the right word; either way the letter is done and the wheel moves on. A done letter is never asked again.
- **Pasar** leaves the active letter pending and moves on. After the last letter, the wheel continues with the letters still pending, again in alphabetical order, lap after lap, until none is pending.
- Upper/lower case, accents and surrounding spaces do not matter when answering (Á = A … Ú = Ü = U), but **Ñ** and **N** are different letters.
- The game ends when no letter is pending, when the player chooses **Terminar**, or when the timer (if chosen) runs out. The result shows the number of right, wrong and unanswered letters, and the hidden word of every letter.
- The **timer is optional** and chosen by the player before starting.

## Clarifications

### Session 2026-12-14

- Q: Must every wheel cover all 27 letters? → A: No — the teacher may leave letters out, but a wheel needs at least 10 letters in play; missing letters do not appear on the wheel.
- Q: Who sets the timer? → A: The player, before each game: off by default, or 3, 5 or 10 minutes.
- Q: What is the game called? → A: "La rueda de letras" (not the TV show's name).
- Q: What happens after a wrong answer? → A: The letter is final (no retry), and the right word is shown for a moment before the next letter becomes active.
- Q: Can a letter accept other answers (synonyms, plural)? → A: No — exactly one word per letter; only that word (as matched by FR-007) is right. *(Changed 2026-12-14 after implementation: a letter may also list up to 4 other accepted answers — see FR-020.)*

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a wheel (Priority: P1)

A signed-in player opens a wheel, sees the ring of letters with the first letter active and its clue, types answers, skips the ones they don't know, comes back to them on the next lap, and finishes with a score and every word revealed.

On local and test setups a sample wheel exists from the start so the game can be seen and tested before the teacher creates one; the live site starts with no wheels.

**Why this priority**: The game itself — the wheel, answering, skipping and coming back — is the whole point of the request; everything else only matters once it can be played.

**Independent Test**: On a local setup, open the sample wheel, answer some letters right and some wrong, skip a few, go round a second lap, and finish; every rule in the Overview can be checked on screen.

**Acceptance Scenarios**:

1. **Given** the sample wheel, **When** the player starts it, **Then** they see every letter in play in a circle in alphabetical order, the first letter highlighted as active, its clue with "Empieza por A" (or "Contiene la A"), an answer box, **Pasar**, and a live count of right and wrong answers.
2. **Given** an active letter, **When** the player types the right word (any case, with or without accents) and confirms, **Then** the letter turns green, the right-answer count goes up by one, and the next pending letter becomes active.
3. **Given** an active letter, **When** the player confirms a wrong word, **Then** the letter turns red, the wrong-answer count goes up by one, the right word is shown next to the clue for about 3 seconds (or until the player presses **Continuar** / Enter), and then the next pending letter becomes active.
4. **Given** an active letter, **When** the player presses **Pasar**, **Then** the letter stays pending (visibly distinct from green and red), nothing is counted, and the next pending letter becomes active.
5. **Given** the player has passed letters C and H and answered all the others, **When** the last letter of the lap is done, **Then** C becomes active again, then H.
6. **Given** only one pending letter, **When** the player presses **Pasar**, **Then** that same letter stays active.
7. **Given** a word with **Ñ** (e.g. "ESPAÑA"), **When** the player types "espana", **Then** the answer is wrong.
8. **Given** the last pending letter, **When** the player answers it, **Then** the game ends and shows the result: right, wrong and unanswered counts and, for every letter, its hidden word marked as right, wrong or not answered (for wrong answers, what the player typed as well).
9. **Given** a game in progress, **When** the player chooses **Terminar** and confirms, **Then** the game ends at once; every still-pending letter counts as not answered.
10. **Given** a finished game, **When** the player chooses **Jugar otra vez**, **Then** the same wheel starts over with every letter pending.
11. **Given** a phone-sized screen, **When** the game is shown, **Then** the whole wheel, the clue, the answer box and the buttons fit and stay usable without horizontal scrolling, and the on-screen keyboard does not hide the clue or the answer box.

---

### User Story 2 - Play against the clock (Priority: P2)

Before starting a wheel, the player may switch on a timer and pick how long they have. The remaining time is shown during the game; when it runs out, the game ends and the result is shown.

**Why this priority**: The user asked for it explicitly, but the game is complete and useful without it.

**Independent Test**: Start the sample wheel with the shortest time, answer a couple of letters, let the time run out, and check the game ends with the remaining letters counted as not answered.

**Acceptance Scenarios**:

1. **Given** the start screen of a wheel, **When** it appears, **Then** the player can start without a timer (the default) or switch on **Con tiempo** and choose one of the offered durations (3, 5 or 10 minutes).
2. **Given** a timed game, **When** it starts, **Then** a countdown is visible at all times, and it changes look in the last 30 seconds.
3. **Given** a timed game, **When** the time runs out, **Then** no more answers are accepted, the answer being typed is discarded, and the result is shown with every pending letter as not answered.
4. **Given** a game without a timer, **When** it is played, **Then** no countdown is shown and the game only ends when no letter is pending or the player chooses **Terminar**.
5. **Given** a timed game, **When** it ends before the time runs out, **Then** the result also shows how much time was left.

---

### User Story 3 - Find the game in the Juegos area (Priority: P2)

On the Juegos page, the new game appears next to "Adivina la palabra" with its icon, a one-sentence description and a short "how to play". Opening it lists the teacher's wheels as numbered cards, in the teacher's order.

**Why this priority**: Without an entry point the game cannot be found; the Juegos area already exists, so this is small.

**Independent Test**: From the games icon in the header, open Juegos, open "La rueda de letras", see the sample wheel's card, and start it.

**Acceptance Scenarios**:

1. **Given** the Juegos page, **When** it loads, **Then** both games are listed, each with its icon, name, one-sentence description and how-to-play summary.
2. **Given** several wheels, **When** the player opens the game, **Then** the wheels are listed as numbered cards ("Rueda 1", "Rueda 2"…) showing the wheel's topic (if the teacher gave one) and its number of letters — never a word or a clue.
3. **Given** a finished game, **When** the player presses **Siguiente**, **Then** the next wheel of the list starts at its start screen; after the last wheel it returns to the list.
4. **Given** no wheel exists, **When** the player opens the game, **Then** a friendly "no wheels yet" message is shown.
5. **Given** a signed-out visitor, **When** they open the game or any of its addresses, **Then** they get the same sign-in invitation as the rest of the Juegos area and no wheel, clue or word.

---

### User Story 4 - Teacher creates wheels (Priority: P3)

In the admin panel's **Juegos** tab, the teacher chooses the new game and manages its wheels: creates a wheel with an optional topic, fills in, for each letter, the word, the clue and whether the word starts with or contains the letter; edits, reorders and deletes wheels; and plays any saved wheel.

**Why this priority**: This turns the game into teaching material, but the game can be built and shown with the sample wheel first.

**Independent Test**: As the teacher, create a wheel with a topic and several letters, see it appear at the end of the public list, play it, edit one clue, move it to the top, then delete it.

**Acceptance Scenarios**:

1. **Given** the teacher creating a wheel, **When** the editor opens, **Then** it shows one row per letter of the alphabet (A … N, Ñ, O … Z), each with a word, a clue and a "Empieza por / Contiene" choice.
2. **Given** a row set to "Empieza por B", **When** the teacher enters a word that does not start with B (accents and case ignored, Ñ ≠ N), **Then** the row is flagged and the wheel cannot be saved until it is fixed; likewise for "Contiene la X" and a word without X.
3. **Given** a row with a word but no clue (or a clue but no word), **When** the teacher tries to save, **Then** the row is flagged and nothing is saved.
4. **Given** a wheel with fewer than 10 filled letters, **When** the teacher tries to save it, **Then** they are told that at least 10 letters are needed and how many are filled; letter rows left completely empty are not an error.
5. **Given** a saved wheel, **When** the teacher edits it, **Then** players starting a new game get the new version.
6. **Given** several wheels, **When** the teacher moves one up, down or to a position, **Then** the public list follows the new order.
7. **Given** a wheel, **When** the teacher deletes it after confirming, **Then** it disappears from the public list.
8. **Given** anyone who is not the teacher, **When** they try to create, edit, reorder or delete a wheel, **Then** they are refused.

---

### Edge Cases

- **Letters left out of a wheel**: a wheel needs at least 10 of the 27 letters (FR-020). Letters without a word are not part of the game: they are not asked, not counted, and the letter count on the card reflects only the letters in play.
- **Multi-word answers and hyphens** (e.g. "ARCO IRIS"): allowed; spaces and hyphens must be typed but extra spaces between words are ignored.
- **Same word for two letters** (e.g. "ESTRELLA" for "Contiene la R" and "Empieza por E"): allowed — the clues differ.
- **Empty answer**: confirming an empty answer does nothing (it is neither right nor wrong, and does not pass); the player is reminded to type a word or press **Pasar**.
- **Answer with digits or symbols**: accepted as typed and simply judged wrong, like any other wrong answer.
- **Very long clue**: wraps on several lines inside the clue area; never overlaps the wheel or the answer box.
- **Reloading the page or leaving mid-game**: the game is lost and starts over at the start screen; nothing is stored.
- **Switching to another tab during a timed game**: the time keeps running.
- **Teacher edits or deletes a wheel while someone is playing it**: the player's next answer, or their **Terminar** or time-out, is refused; they are told "Esta rueda ha cambiado" (with **Jugar otra vez**) or "Esta rueda ya no existe" (with a link back to the list). Nothing from the old game carries over.
- **Session expires mid-game**: the next answer is refused and the player is asked to sign in again; the game starts over afterwards.
- **Pressing Enter in the answer box**: confirms the answer, like the confirm button.
- **Double-confirming the same answer quickly**: counts once.
- **Many wheels**: there is no cap; the list and the teacher's reordering stay usable.
- **Account without student access** (role user): plays exactly like a student.

## Requirements *(mandatory)*

### Functional Requirements

**Place in the Juegos area**

- **FR-001**: The Juegos area MUST list the new game "La rueda de letras" next to "Adivina la palabra", with its own icon, one-sentence description and how-to-play summary.
- **FR-002**: Access MUST follow the rest of the Juegos area (spec 091): playing and listing wheels only for signed-in accounts of any role; signed-out visitors get the sign-in invitation and MUST NOT be able to obtain any wheel, clue, word or answer result.
- **FR-003**: Wheels MUST be shown to players in the teacher's order as numbered cards showing only the optional topic and the number of letters in play.
- **FR-004**: After a game, **Siguiente** MUST start the next wheel of the list, or return to the list after the last one.

**Game rules (fixed by the site)**

- **FR-005**: The wheel MUST show its letters in a circle in Spanish alphabetical order (Ñ after N), each visibly in one of four states: pending, active, right, wrong.
- **FR-006**: Exactly one letter MUST be active at a time, with its clue and the hint "Empieza por X" or "Contiene la X" as the teacher chose.
- **FR-007**: The player MUST be able to type an answer and confirm it (button or Enter). The answer MUST be judged ignoring upper/lower case, accents (Á=A … Ú=Ü=U), leading/trailing spaces and repeated spaces between words, while Ñ and N stay different. *(Added after implementation:)* an answer that is only **close** to an accepted word also counts as right, shown as "¡Casi! Se escribe X" (the accepted spelling) for a moment and marked in the results table: the regular singular/plural of the word (+s after a vowel, z → ces, +es otherwise, in both directions, both forms ≥ 3 characters), or — on accepted words of 5 letters or more — one typo (one character changed, added or removed, or two neighbouring characters swapped; N ↔ Ñ never counts as a typo).
- **FR-008**: A right answer MUST mark the letter right; a wrong answer MUST mark it wrong and show that letter's right word for about 3 seconds, or until the player continues (button or Enter), whichever comes first. Either way the letter is done for the rest of the game (no retry) and then the next pending letter becomes active. In a timed game the clock keeps running while the word is shown.
- **FR-009**: **Pasar** MUST leave the active letter pending and make the next pending letter active. "Next" MUST mean the next pending letter in alphabetical order after the active one, wrapping from the end of the wheel to the start, so passed letters come back on the following lap.
- **FR-010**: The game MUST show, during play, the number of right answers, wrong answers and letters still pending.
- **FR-011**: The game MUST end when no letter is pending, when the player chooses **Terminar** (after a confirmation), or when the timer runs out. No answers are accepted afterwards.
- **FR-012**: The result MUST show the right, wrong and unanswered counts and, for every letter in play, its word, its state and, for a wrong answer, what the player typed; then offer **Jugar otra vez** and **Siguiente**.
- **FR-013**: A letter's word MUST NOT be obtainable by the player before that letter is done — not from the page nor from its data. During play, a confirmed answer reveals whether it is right and, only when it is wrong, that letter's word (FR-008); the words of letters still pending are revealed only when the game ends.
- **FR-014**: A game MUST always be played against one version of the wheel; if the teacher edits or deletes the wheel during a game, the player's next answer, or the end of the game (**Terminar** or time running out), MUST be refused with an explanation and a way to start over or go back to the list.
- **FR-015**: Nothing about a player's games MUST be stored: no scores, history or ranking; reloading starts over.

**Optional timer**

- **FR-016**: Before starting, the player MUST be able to choose to play without a timer (default) or with one of the durations 3, 5 or 10 minutes.
- **FR-017**: In a timed game the remaining time MUST be shown at all times, MUST keep running while the player answers, passes or leaves the tab, and MUST change look in its last 30 seconds.
- **FR-018**: When the time runs out the game MUST end as described in FR-011, counting pending letters as not answered; a game that ends earlier MUST show the time left in the result.

**Wheels (teacher)**

- **FR-019**: Only the teacher MUST be able to create, edit, reorder (up, down, to a position) and delete wheels from the admin panel, and MUST be able to play any saved wheel from there.
- **FR-020**: A wheel MUST have an optional topic (plain text, up to 60 characters) and, for each letter in play, one main word (the one shown to players), up to **4** other accepted answers (optional; each must fit the letter like the word, duplicates are dropped; an answer matching any of them, as in FR-007, is right), a clue and a "Empieza por" / "Contiene" choice. A wheel MUST have at least **10** letters in play and at most all 27; the other letters are left empty, do not appear on the wheel and are not counted. A letter row is either completely empty or completely filled.
- **FR-021**: A word MUST be 1–30 characters made only of Spanish letters (A–Z, Ñ, Á, É, Í, Ó, Ú, Ü, either case), spaces and hyphens, with at least one letter; it is stored and shown in capitals.
- **FR-022**: A clue MUST be 1–200 characters of plain text.
- **FR-023**: For "Empieza por X" the word MUST start with the letter X, and for "Contiene la X" it MUST contain X, comparing letters as in FR-007 (accents ignored, Ñ ≠ N). Invalid rows MUST be pointed out row by row and block saving.
- **FR-024**: There MUST be no limit on the number of wheels.
- **FR-025**: On local and test setups only, a sample wheel MUST exist from the start; the live site MUST start with no wheels.

**Presentation**

- **FR-026**: The game MUST follow the site's look, give immediate visual feedback on each answer and pass, and be fully usable on phones, tablets and desktops.
- **FR-027**: The game MUST be usable with a keyboard and a screen reader: the active letter, its clue, the result of each answer, the remaining time (at sensible intervals, not every second) and the end of the game are announced; animations are skipped for players who prefer reduced motion. The wheel's states MUST be distinguishable without relying on colour alone.
- **FR-028**: Game screens MUST follow the site's language switching like the rest of the Juegos area; clues and words stay as the teacher wrote them.

### Key Entities

- **Game "La rueda de letras"**: defined by the site — name, icon, description, how-to-play, fixed rules (alphabet order, pass and come back, answer matching, timer durations). Not edited by the teacher.
- **Wheel (instance)**: an optional topic, its position in the list, and its letters in play. Created and managed by the teacher.
- **Wheel letter**: a letter of the alphabet within a wheel — its word, its clue and whether the word starts with or contains the letter.
- **Game in progress**: one attempt by a player at a wheel — the state of each letter (pending, right, wrong), the answers given, the active letter, and the timer if chosen. Exists only while the player plays; never stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in player reaches a playable wheel from the home page in at most 4 clicks.
- **SC-002**: In testing, at least 9 out of 10 people answer or pass their first letter within 20 seconds of starting, without help.
- **SC-003**: Each answer gives visible feedback (the right/wrong mark, and the right word after a miss) in under half a second. After a right answer or **Pasar** the next letter becomes active within half a second; after a wrong answer, it does so as soon as the reveal pause ends (FR-008).
- **SC-004**: On a 375-pixel-wide phone, a wheel of 27 letters, the clue, the answer box and the buttons are all visible and usable without horizontal scrolling.
- **SC-005**: In no case can a player read the word of a letter before that letter has been answered or the game has ended.
- **SC-006**: A timed game ends within 1 second of its time running out.
- **SC-007**: The teacher can create a complete wheel of 27 letters in under 15 minutes, with every invalid row pointed out before saving.

## Assumptions

- **Name and look**: the request names a well-known TV quiz. The site builds the same kind of game — an alphabet ring of definitions, a common activity in Spanish classes — under its own name, **"La rueda de letras"** (confirmed in Clarifications), with its own visuals in the site's style and a **"Pasar"** skip button. It does not use the show's name, logo, music, sounds or presentation.
- **Single player, one attempt per letter**: as in the classic format, a wrong answer is final for that letter (no retry); only **Pasar** keeps a letter open. This keeps the challenge and makes the score meaningful. Showing the right word right after a wrong answer (confirmed in Clarifications) turns each mistake into a learning moment while the clue is still fresh.
- **One main word per letter, plus optional other accepted answers** (the Clarifications answer was changed after implementation): the teacher may list up to 4 synonyms or other forms per letter; anything else is judged wrong like any other wrong answer. Players are always shown the main word; the other accepted answers appear only in the results table, once the game is over.
- **"Empieza por" / "Contiene"**: the classic way to cover hard letters (Ñ, K, W, X, Y): the teacher picks per letter.
- **Answer matching** reuses the rules of "Adivina la palabra" (accents ignored, Ñ distinct) so the two games behave alike for learners who cannot type accents.
- **Timer chosen by the player**, off by default, with three fixed durations (3, 5, 10 minutes), confirmed in Clarifications; the teacher sets nothing about time. The timer is a learning aid shown on the player's screen, not an exam control: since nothing is recorded, nobody gains from bypassing it.
- **No pause**: a timed game cannot be paused; players who want no pressure play without the timer.
- **No scores stored**, no leaderboard, no progress tracking — like "Adivina la palabra".
- **No draft state** for wheels: a saved wheel is visible to players at once, consistent with spec 091; the teacher can play it from the panel before telling students about it.
- Wheels belong to the game as a whole, not to a course level, unit or lesson.
- The sample wheel for local/test setups uses simple, beginner-level Spanish vocabulary.
- Relies on the Juegos area, its access rules, header icon and admin **Juegos** tab from spec 091.
