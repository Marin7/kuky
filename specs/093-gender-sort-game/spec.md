# Feature Specification: Gender-sort game ("¿El o la?")

**Feature Branch**: `093-gender-sort-game`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Implement a new game type for genders. ¿El o la? (gender sort). Words fly in and the student drops them into el or la against a timer."

## Overview

A third game joins the **Juegos** area (spec 091), next to "Adivina la palabra" and "La rueda de letras". **¿El o la?** trains the grammatical gender of Spanish nouns: nouns arrive on screen one at a time, without their article, and the player sorts each one into the **el** box or the **la** box before time runs out.

As with every game on the site (spec 091), the **rules are fixed by the site** and the teacher only creates **instances**: here, an instance is a **word set** — a list of nouns, each with the article it takes (**el** or **la**), an optional short hint to tell apart words with two meanings, and an optional note explaining the answer (for example *"el agua: femenino, pero lleva el en singular"*).

Rules (decided here, see Assumptions for the reasoning):

- A round uses every word of the chosen set, in a new random order each time.
- One word at a time **flies in** and waits to be sorted. The player sorts it by dragging it onto **el** or **la**, by tapping/clicking one of the two boxes, or with the keyboard.
- A **right** sort counts one point and the next word flies in at once. A **wrong** sort counts as a mistake, briefly shows the right article with the word (and the teacher's note, if any), then the next word flies in. Each word is sorted only once per round — no retry.
- The round is played **against one countdown for the whole round**: before starting, the player picks **1, 2 or 3 minutes** (1 minute preselected) and tries to sort as many words as possible before it runs out. There is no time limit per word.
- The round ends when every word has been sorted or the time is up. The result shows the right, wrong and not-sorted counts, the time used, and a review list of every word with its right article, marking the player's mistakes and showing the teacher's notes. **Repasar fallos** then replays just the words that were wrong or not sorted.

## Clarifications

### Session 2026-12-14

- Q: What does the timer measure? → A: One countdown for the whole round; the player picks 1, 2 or 3 minutes before starting; no per-word limit.
- Q: Should players be able to replay only their mistakes? → A: Yes — **Repasar fallos** on the result screen starts a round with only the wrong and not-sorted words of the last round, in a new random order, same timer rules.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a round (Priority: P1)

A signed-in player opens a word set, starts the round, sorts the words that fly in into **el** or **la** as fast as they can, sees right/wrong feedback on each one, and ends with a score and a review of their mistakes.

On local and test setups a sample word set exists from the start, so the game can be seen and tested before the teacher creates one; the live site starts with no word sets.

**Why this priority**: The game itself is the whole request; everything else only matters once it can be played.

**Independent Test**: On a local setup, open the sample set, sort some words right and some wrong, let the round end, and check the score and the review list.

**Acceptance Scenarios**:

1. **Given** the start screen of a set, **When** it appears, **Then** the player can choose 1, 2 or 3 minutes (1 minute preselected) and press **Empezar**; the countdown starts when the first word flies in.
2. **Given** the sample word set, **When** the player starts it, **Then** they see two clearly labelled boxes, **el** and **la**, the timer, the score so far, how many words are left, and the first word flying in.
3. **Given** a word on screen, **When** the player drags it onto the right box (or taps/clicks the right box, or uses the keyboard), **Then** it is marked right, the right count goes up by one and the next word flies in.
4. **Given** a word on screen, **When** the player sorts it into the wrong box, **Then** it is marked wrong, the wrong count goes up by one, the word is shown with its right article (e.g. "**el** mapa") and the teacher's note if there is one, for about 2 seconds or until the player continues (button or Enter), and then the next word flies in.
5. **Given** a word with a hint (e.g. "cometa — juguete"), **When** it flies in, **Then** the hint is shown under the word.
6. **Given** the last word of the set, **When** the player sorts it, **Then** the round ends and the result is shown.
7. **Given** the time runs out, **When** a word is on screen, **Then** sorting stops at once, that word and every word not yet shown count as not sorted, and the result is shown.
8. **Given** the result screen, **When** it appears, **Then** it shows the right, wrong and not-sorted counts, the time used, and every word of the round with its right article — the player's mistakes first and highlighted, each with the teacher's note if any.
9. **Given** a finished round, **When** the player chooses **Jugar otra vez**, **Then** the same set starts over with all words, in a new random order.
10. **Given** a phone-sized touch screen, **When** the game is played, **Then** the word, both boxes, the timer and the score fit without scrolling, and words can be sorted by dragging or by tapping a box.
11. **Given** the same word set played twice, **When** the second round starts, **Then** the words come in a different order.
12. **Given** a result with at least one wrong or not-sorted word, **When** the player chooses **Repasar fallos**, **Then** a new round starts with only those words, in a new random order, with the duration chosen before (changeable on the start screen); its own result again offers **Repasar fallos** if anything was missed.
13. **Given** a round where every word was sorted right, **When** the result is shown, **Then** **Repasar fallos** is not offered.

---

### User Story 2 - Find the game in the Juegos area (Priority: P2)

On the Juegos page the new game appears next to the other two games with its icon, one-sentence description and short "how to play". Opening it lists the teacher's word sets as numbered cards in the teacher's order.

**Why this priority**: Without an entry point the game cannot be found; the Juegos area already exists, so this is small.

**Independent Test**: From the games icon in the header, open Juegos, open "¿El o la?", see the sample set's card and start it.

**Acceptance Scenarios**:

1. **Given** the Juegos page, **When** it loads, **Then** all three games are listed, each with its icon, name, description and how-to-play summary.
2. **Given** several word sets, **When** the player opens the game, **Then** the sets are listed as numbered cards ("Lista 1", "Lista 2"…) showing the set's topic (if the teacher gave one) and its number of words — never a word or an article.
3. **Given** a finished round, **When** the player presses **Siguiente**, **Then** the next set of the list opens at its start screen; after the last set it returns to the list.
4. **Given** no word set exists, **When** the player opens the game, **Then** a friendly "no lists yet" message is shown.
5. **Given** a signed-out visitor, **When** they open the game or any of its addresses, **Then** they get the same sign-in invitation as the rest of the Juegos area and no word or article.

---

### User Story 3 - Teacher manages word sets (Priority: P3)

In the admin panel's **Juegos** tab, the teacher chooses the new game and manages its word sets: creates a set with an optional topic, adds nouns one by one (word, article, optional hint, optional note) or pastes a list with one "el …" / "la …" per line; edits, reorders and deletes sets; and plays any saved set.

**Why this priority**: This turns the game into teaching material, but the game can be built and shown with the sample set first.

**Independent Test**: As the teacher, create a set by pasting ten lines like "el mapa" / "la mano", add a note to one word, save, see it at the end of the public list, play it, move it to the top, then delete it.

**Acceptance Scenarios**:

1. **Given** the teacher creating a set, **When** the editor opens, **Then** they can enter an optional topic and add word rows, each with the word, an **el** / **la** choice, an optional hint and an optional note.
2. **Given** the paste box, **When** the teacher pastes lines such as "el mapa", "La Mano", "  la  foto ", **Then** each becomes a word row with the right article (case and extra spaces ignored); lines that do not start with "el " or "la " are pointed out and not added.
3. **Given** two rows with the same word (case and accents ignored) and the same hint, **When** the teacher tries to save, **Then** the duplicates are pointed out and nothing is saved.
4. **Given** a set with fewer than 10 words or more than 60, **When** the teacher tries to save, **Then** they are told the allowed range and how many words there are.
5. **Given** a saved set, **When** the teacher edits it, **Then** players starting a new round get the new version.
6. **Given** several sets, **When** the teacher moves one up, down or to a position, **Then** the public list follows the new order.
7. **Given** a set, **When** the teacher deletes it after confirming, **Then** it disappears from the public list.
8. **Given** anyone who is not the teacher, **When** they try to create, edit, reorder or delete a set, **Then** they are refused.

---

### Edge Cases

- **Feminine nouns that take "el"** (el agua, el águila, el hacha): the teacher sets **el** as the answer; the note field is there to explain why. The game judges only the article, never the noun's gender as such.
- **Words that take either article with different meanings** (el/la cometa, el/la capital, el/la orden): allowed as two separate rows only if their hints differ, so the player can tell which one is meant.
- **Words that take either article with the same meaning** (el/la estudiante, el/la mar): not supported — each row has exactly one right article; the teacher should leave such words out (see Assumptions).
- **Multi-word nouns** (e.g. "arco iris", "fin de semana"): allowed.
- **Sorting twice quickly** (double tap, drag released over a box right after a tap): counts once.
- **Dropping a word outside both boxes**: the word goes back to where it was; nothing is counted.
- **Reloading the page or leaving mid-round**: the round is lost and starts over at the start screen; nothing is stored.
- **Switching to another tab during a round**: the time keeps running.
- **Teacher edits or deletes a set while someone is playing it**: the player's next sort is refused and they are told "Esta lista ha cambiado" (with **Jugar otra vez**) or "Esta lista ya no existe" (with a link back to the list).
- **Review round with very few words** (even one): allowed; it ends as soon as they are sorted.
- **Set edited or deleted between a round and its Repasar fallos**: handled like an edit during a round — refused with "Esta lista ha cambiado" / "Esta lista ya no existe".
- **Connection drops while sorting**: the word stays in play and is not counted; a short "No se pudo comprobar, inténtalo de nuevo" message appears and the player can sort it again. The time keeps running.
- **Session expires mid-round**: the next sort is refused and the player is asked to sign in again; the round starts over afterwards.
- **Set too big for the time chosen** (e.g. 60 words in 1 minute): normal — the round ends with words not sorted, and the result says how many.
- **All words sorted before time is up**: the round ends at once and the result shows the time used.
- **Very long word, hint or note**: wraps inside its area; never hides the boxes or the timer.
- **Account without student access** (role user): plays exactly like a student.

## Requirements *(mandatory)*

### Functional Requirements

**Place in the Juegos area**

- **FR-001**: The Juegos area MUST list the new game "¿El o la?" next to the existing games, with its own icon, one-sentence description and how-to-play summary.
- **FR-002**: Access MUST follow the rest of the Juegos area (spec 091): playing and listing word sets only for signed-in accounts of any role; signed-out visitors get the sign-in invitation and MUST NOT be able to obtain any word, article or sort result.
- **FR-003**: Word sets MUST be shown to players in the teacher's order as numbered cards showing only the optional topic and the number of words.
- **FR-004**: After a round, **Siguiente** MUST open the next set of the list, or return to the list after the last one.

**Game rules (fixed by the site)**

- **FR-005**: A round MUST use every word of the set exactly once (a review round: every word it was given, see FR-012a), in a random order that changes from round to round.
- **FR-006**: Exactly one word MUST be in play at a time; it MUST arrive with a short fly-in movement and show its hint, if any. The word MUST be shown without any article or other clue to its gender.
- **FR-007**: The player MUST be able to sort the word into **el** or **la** in three ways: dragging it onto a box, tapping/clicking a box, and with the keyboard (one key per box, shown on screen).
- **FR-008**: A right sort MUST mark the word right and bring the next word at once. A wrong sort MUST mark it wrong and show the word with its right article, plus the teacher's note if any, for about 2 seconds or until the player continues (button or Enter), whichever comes first; then the next word comes. Each word is sorted only once per round (no retry); the timer keeps running while the right article is shown.
- **FR-009**: During play the game MUST show the right and wrong counts, the number of words left and the remaining time.
- **FR-010**: The round MUST be played against a single countdown for the whole round, whose length the player picks before starting among **1, 2 or 3 minutes** (1 minute preselected). There MUST be no time limit per word. The countdown MUST start when the first word flies in, keep running while a mistake is shown or the tab is hidden, and change look in its last 10 seconds. Every word not sorted when time is up MUST count as not sorted.
- **FR-011**: The round MUST end when every word has been sorted or when the time is up; no sort is accepted afterwards.
- **FR-012**: The result MUST show the right, wrong and not-sorted counts, the time used, and the list of every word with its right article, mistakes first and highlighted, each with the teacher's note; then offer **Jugar otra vez**, **Siguiente** and, when at least one word was wrong or not sorted, **Repasar fallos**.
- **FR-012a**: **Repasar fallos** MUST start a review round with only the wrong and not-sorted words of the round just finished, in a new random order, under the same rules (FR-005–FR-015), with the duration picked on its start screen (the last choice preselected). A review round has the same result screen, so the player can keep reviewing until every word is right. **Jugar otra vez** always restarts with the whole set. Review rounds are not stored either.
- **FR-013**: The right article of a word MUST NOT be obtainable by the player before they have sorted that word — not from the page nor from its data. The articles of words not yet sorted are revealed only when the round ends.
- **FR-014**: A round MUST always be played against one version of the set; if the teacher edits or deletes the set during a round, the player's next sort MUST be refused with an explanation and a way to start over or go back to the list.
- **FR-015**: Nothing about a player's rounds MUST be stored: no scores, history or ranking; reloading starts over.

**Word sets (teacher)**

- **FR-016**: Only the teacher MUST be able to create, edit, reorder (up, down, to a position) and delete word sets from the admin panel, and MUST be able to play any saved set from there.
- **FR-017**: A word set MUST have an optional topic (plain text, up to 60 characters) and **10 to 60** words.
- **FR-018**: Each word MUST have: the noun (1–30 characters: Spanish letters, spaces and hyphens, at least one letter; stored and shown in lower case, with the teacher's accents), the article **el** or **la**, an optional hint (plain text, up to 40 characters) and an optional note (plain text, up to 150 characters).
- **FR-019**: Within a set, two words MUST NOT have the same noun and the same hint (case, accents and extra spaces ignored); duplicates MUST be pointed out and block saving.
- **FR-020**: The teacher MUST be able to add many words at once by pasting lines of the form "el …" / "la …" (case and surrounding spaces ignored); unrecognized lines MUST be pointed out and not added.
- **FR-021**: Invalid rows MUST be pointed out row by row before saving and block saving.
- **FR-022**: There MUST be no limit on the number of word sets.
- **FR-023**: On local and test setups only, a sample word set MUST exist from the start (including at least one "el agua"-type word with a note); the live site MUST start with no word sets.

**Presentation**

- **FR-024**: The game MUST follow the site's look, give immediate visual feedback on each sort, and be fully usable on phones, tablets and desktops, with touch, mouse and keyboard.
- **FR-025**: The game MUST be usable with a keyboard and a screen reader: the word in play, the result of each sort, the remaining time (at sensible intervals, not every second) and the end of the round are announced; the fly-in and other movements are skipped for players who prefer reduced motion. Right and wrong MUST be distinguishable without relying on colour alone.
- **FR-026**: Game screens MUST follow the site's language switching like the rest of the Juegos area; words, hints and notes stay as the teacher wrote them; "el" and "la" are always shown as such.

### Key Entities

- **Game "¿El o la?"**: defined by the site — name, icon, description, how-to-play, fixed rules (random order, one sort per word, timer, feedback). Not edited by the teacher.
- **Word set (instance)**: an optional topic, its position in the list, and its words. Created and managed by the teacher.
- **Word**: a noun within a set — its text, its article (el/la), an optional hint and an optional note.
- **Round in progress**: one attempt by a player at a set — the order of the words, which have been sorted and how, the counts, and the timer. Exists only while the player plays; never stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in player reaches a playable word set from the home page in at most 4 clicks.
- **SC-002**: In testing, at least 9 out of 10 people sort their first word within 10 seconds of starting, without help.
- **SC-003**: Each sort gives visible feedback in under half a second; after a right sort the next word is in play within half a second.
- **SC-004**: On a 375-pixel-wide phone, the word, both boxes, the timer and the score are visible and usable without scrolling.
- **SC-005**: The game's screens and data never show a word's article before the player has sorted that word or the round has ended.
- **SC-006**: A round ends within 1 second of its time running out.
- **SC-007**: The teacher can create a set of 20 words by pasting a list in under 3 minutes, with every invalid line pointed out.

## Assumptions

- **Name**: "¿El o la?", as in the request; it describes the activity and is the site's own.
- **Articles only, singular only**: the game asks for the singular definite article (el/la). Plurals (los/las), indefinite articles (un/una) and neuter "lo" are out of scope.
- **One right article per word**: words used with both articles and the same meaning (el/la estudiante) are left out; words whose meaning changes with the article (el/la cometa) can appear as separate rows told apart by their hint.
- **Feminine nouns with "el"** (el agua) are judged by the article they take, because that is what learners must produce; the optional note explains the rule.
- **One sort per word, right article shown after a mistake**, like the wrong-answer reveal of "La rueda de letras": the score stays meaningful and every mistake becomes a learning moment.
- **Random order every round**, so repeating a set trains gender, not the memorized sequence.
- **Set size 10–60 words**: enough for a meaningful round and short enough to finish in a few minutes.
- **No scores stored**, no leaderboard, no progress tracking — like the other games. The timer is a learning aid on the player's screen, not an exam control.
- **Articles are protected from the game, not from hand-made requests**: a player who sends the check or end-of-round request by hand can learn articles early. Like Terminar in "La rueda de letras", this counts as playing or ending the round; nothing is recorded, so nobody gains from it.
- **No pause**: a round cannot be paused.
- **Timer always on** (unlike La rueda de letras, where it is optional): racing the clock is the point of this game; the player only chooses how long (confirmed in Clarifications).
- **No draft state** for sets: a saved set is visible to players at once, consistent with spec 091.
- Word sets belong to the game as a whole, not to a course level, unit or lesson.
- The sample set for local/test setups uses simple, beginner-level nouns, including typical traps (el mapa, el día, la mano, el agua).
- Relies on the Juegos area, its access rules, header icon and admin **Juegos** tab from spec 091.
