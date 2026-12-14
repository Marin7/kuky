# Feature Specification: Games section and "Adivina la palabra"

**Feature Branch**: `091-guess-word-game`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Create the concept of Games/Juegos and start implementing the game "Adivina la palabra". The game rules will be defined here in the code, while the teacher can then instantiate a game using their preferred word to guess and the description of the word. Add a separate section for games, next to B2 icon. I want you to create the visuals of how the game looks like and use a dummy word for testing purposes."

## Overview

The site gets a new area, **Juegos**, separate from the four courses (A1–B2). A *game* is a kind of play whose **rules are fixed by the site** (the teacher cannot change them). The teacher creates **game instances**: for "Adivina la palabra", an instance is one word to guess plus a description of that word. Signed-in visitors open the Juegos area from a games icon shown right after the B2 course icon, pick a word and play; signed-out visitors are invited to sign in.

"Adivina la palabra" is the first and, for now, the only game. Its rules (decided here, see Assumptions for the reasoning):

- The visitor sees the **description** of the word as the clue and one empty tile per letter of the word.
- They guess **one letter at a time**, using an on-screen Spanish keyboard or their own keyboard.
- A correct letter appears in **every** tile where it occurs. A wrong letter costs one of **6 lives**.
- Accents do not have to be typed: guessing **A** also reveals **Á**; **E** reveals **É**; **U** reveals **Ú** and **Ü**, and so on. **Ñ** is its own letter, different from **N**.
- The round is **won** when every letter is revealed, and **lost** when the 6 lives are used up; in both cases the whole word is then shown, and the visitor can play again or move to the next word.
- Each letter can only be guessed once per round; letters already tried are marked as right or wrong on the keyboard.
- At any moment the visitor can press **Resolver** and type the whole word. A right answer wins the round at once; a wrong one costs **1 life** (like a wrong letter). Accents and upper/lower case do not matter in the typed word, but Ñ still differs from N.

## Clarifications

### Session 2026-12-14

- Q: How is "Adivina la palabra" played? → A: Letter by letter with 6 lives, plus a "Resolver" button to type the whole word; a wrong full guess costs 1 life.
- Q: Who can play the games? → A: Only people signed in with an account (any role: user, student or teacher); signed-out visitors are invited to sign in.
- Q: Should words be linked to course levels? → A: No — one shared list per game, no level, unit or lesson link.
- Q: How do players choose a word? → A: Both a prominent "Palabra al azar" button and the numbered list; after a round, "Siguiente" follows the list when the player came from it, otherwise picks another random word.
- Q: Where should the sample word MARIPOSA exist? → A: Only on local and test setups; the live site starts with no words.
- Q: Should the teacher be able to hide words from players? → A: No — no hidden/draft state; a saved word is visible to players at once.
- Q: When does the description (clue) appear? → A: From the start of every round, always visible; there is no hint button.
- Q: How many words can one game hold? → A: No limit.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play "Adivina la palabra" (Priority: P1)

A signed-in visitor (anyone with an account, student or not) opens a word of "Adivina la palabra", reads the description, guesses letters and either finds the word or runs out of lives. The screen is friendly and colourful, in the style of the rest of the site: the clue on top, the word tiles in the middle, the remaining lives clearly visible, and the letter keyboard below.

On local and test setups, a sample word with its description is available from the start (the dummy word **MARIPOSA** — "Insecto con alas grandes y de colores que antes fue una oruga."), so the game can be seen and tested before the teacher has created any word of their own. The live site starts with no words.

**Why this priority**: The game itself — its rules and how it looks — is the heart of the feature and what the request asks to see first. Everything else (the section, the teacher's words) only matters once there is a game worth playing.

**Independent Test**: On a local or test setup, open the sample word, play one round guessing right and wrong letters until winning, then play another round losing all lives; every rule listed in the Overview can be checked on screen.

**Acceptance Scenarios**:

1. **Given** the sample word MARIPOSA, **When** a visitor opens it, **Then** they see its description, 8 empty tiles, 6 lives and a keyboard with all Spanish letters (including Ñ).
2. **Given** a round in progress, **When** the visitor guesses **A**, **Then** both A tiles are revealed at once, the A key is marked as correct and cannot be pressed again, and no life is lost.
3. **Given** a round in progress, **When** the visitor guesses a letter that is not in the word, **Then** one life is lost, the key is marked as wrong, and the lives indicator shows the new count.
4. **Given** a word containing **Ó** (e.g. "CANCIÓN"), **When** the visitor guesses **O**, **Then** the Ó tile is revealed with its accent.
5. **Given** a word containing **Ñ**, **When** the visitor guesses **N**, **Then** the Ñ tile stays hidden (and vice versa).
6. **Given** all letters but one are revealed, **When** the visitor guesses the last one, **Then** a "won" message appears with the full word, and the keyboard stops accepting letters.
7. **Given** one life left, **When** the visitor guesses a wrong letter, **Then** a "lost" message appears, the missing letters are shown (visibly distinguished from the ones the visitor found), and the keyboard stops accepting letters.
8. **Given** a finished round, **When** the visitor chooses to play again, **Then** a new round of the same word starts with all tiles hidden and 6 lives.
9. **Given** a visitor using a physical keyboard, **When** they type a letter key, **Then** it counts as a guess exactly like pressing the on-screen key.
10. **Given** a round in progress, **When** the visitor presses **Resolver** and types "mariposa" (lower case, with or without accents), **Then** the round is won at once and the full word is shown.
11. **Given** a round in progress with 3 lives, **When** the visitor presses **Resolver** and types a wrong word, **Then** one life is lost, the round goes on with 2 lives, and no tile is revealed.
12. **Given** one life left, **When** the visitor submits a wrong word through **Resolver**, **Then** the round is lost exactly as after a wrong last letter.
13. **Given** a phone-sized screen, **When** the game is shown, **Then** the clue, tiles, lives and keyboard all fit and remain usable without horizontal scrolling.

---

### User Story 2 - Find the games next to the courses (Priority: P2)

Anyone on the site notices a **games icon** right after the B2 course icon (in the header strip next to the logo, and in the mobile menu next to the course list) and, from it, reaches the **Juegos** page. That page lists the available games — today only "Adivina la palabra", with a short explanation of how to play — and, inside it, the words the teacher has created (plus, on local and test setups, the sample word), in the teacher's order.

**Why this priority**: Without an entry point the game cannot be found; but the entry point is simple and only valuable once the game exists.

**Independent Test**: From the home page, click the games icon next to B2, reach the Juegos page, open "Adivina la palabra" and start the sample word (local or test setup).

**Acceptance Scenarios**:

1. **Given** any page with the site header on a wide screen, **When** the visitor looks at the course icons next to the logo, **Then** a games icon appears right after B2, visually set apart as its own section (not a fifth course), with an accessible name "Juegos".
2. **Given** the mobile menu, **When** the visitor opens it, **Then** a "Juegos" entry appears right after the course list.
3. **Given** the Juegos page, **When** it loads, **Then** "Adivina la palabra" is shown with its icon, a one-sentence description and a short "how to play" summary.
4. **Given** "Adivina la palabra" with several words, **When** the visitor opens it, **Then** the words are listed as numbered cards ("Palabra 1", "Palabra 2"…) showing only the number of letters — never the word nor its description.
5. **Given** a finished round of a word opened from the list, **When** the visitor presses **Siguiente**, **Then** the next word of the list starts; on the last word, the button takes them back to the list instead.
6. **Given** "Adivina la palabra" with several words, **When** the visitor presses **Palabra al azar** (shown above the list, more prominent than the cards), **Then** a randomly chosen word starts.
7. **Given** a finished round of a word opened at random, **When** the visitor presses **Siguiente**, **Then** another random word starts, never the one just played (when there are at least 2 words).
8. **Given** no word exists at all, **When** the visitor opens "Adivina la palabra", **Then** a friendly "no words yet" message is shown and **Palabra al azar** is not offered.
9. **Given** a signed-out visitor, **When** they click the games icon or open any games address directly, **Then** they see a short explanation that games are for signed-in users and a button to sign in or create an account — no game, word list or word is shown.
10. **Given** a signed-out visitor who signs in from that invitation, **When** sign-in succeeds, **Then** they can reach the Juegos page without searching for it again.

---

### User Story 3 - Teacher creates their own words (Priority: P3)

The teacher, in the admin panel, opens a **Juegos** tab, chooses "Adivina la palabra" and manages the words: adds a word with its description, edits or deletes one, and changes their order. The teacher can play any saved word straight from the panel.

**Why this priority**: This is what turns the game from a demo into teaching material, but the game and its visuals can be built and shown with the sample word first.

**Independent Test**: As the teacher, create the word "CANCIÓN" with a description, see it appear in the public list, play it, edit its description, move it above the sample word, then delete it.

**Acceptance Scenarios**:

1. **Given** the teacher in the Juegos tab, **When** the teacher saves a new word with a description, **Then** it appears at the end of the public list immediately.
2. **Given** a word with characters other than letters (digits, symbols, emoji), **When** the teacher tries to save it, **Then** the teacher is told which characters are not allowed and nothing is saved.
3. **Given** a word that already exists in the game (same letters, ignoring upper/lower case), **When** the teacher tries to save it, **Then** the teacher is told it is a duplicate.
4. **Given** an existing word, **When** the teacher edits the word or its description, **Then** visitors starting a new round get the new version.
5. **Given** several words, **When** the teacher moves one up or down, **Then** the public list follows the new order.
6. **Given** an existing word, **When** the teacher deletes it (after confirming), **Then** it disappears from the public list.
7. **Given** a visitor who is not the teacher, **When** they try to create, edit, reorder or delete a word, **Then** they are refused.

---

### Edge Cases

- **Word with a space or hyphen** (e.g. "ARCO IRIS"): spaces and hyphens are shown from the start as gaps/hyphens, are not guessable, and do not count as letters to find.
- **Repeated letters**: one guess reveals all occurrences; it is never necessary to guess the same letter twice.
- **Accented and unaccented forms in the same word** (e.g. "ÁRBOL" has Á, a word may have both A and Á): a single guess of A reveals all of them.
- **Ü** (e.g. "PINGÜINO"): revealed by guessing U.
- **Lower/upper case**: the word is always displayed in capitals, whatever the teacher typed; matching ignores case.
- **Very long description**: the clue wraps on several lines and never overlaps the tiles or keyboard.
- **Long word on a phone**: tiles shrink or wrap so the whole word stays visible.
- **Reloading the page mid-round**: the round starts over (nothing is saved).
- **Teacher edits a word while someone is playing it**: the player's next guess is refused, they see "Esta palabra ha cambiado" with **Jugar otra vez**, and the new round uses the new version. No life is lost and nothing from the old round carries over.
- **Teacher deletes a word while someone is playing it**: the next guess shows "Esta palabra ya no existe" with a link back to the list.
- **Hundreds of words**: there is no cap; the list and random pick still work, and reordering a word far down the list does not require hundreds of clicks.
- **Only one word exists**: **Palabra al azar** and the random **Siguiente** start that same word again.
- **Repeated key presses / pressing an already-tried letter**: ignored, no life lost.
- **Resolver with the same wrong word twice** in a round: the repeat is ignored and costs no life; the visitor is reminded it was already tried.
- **Resolver with an empty answer, or one with characters other than letters, spaces or hyphens**: not accepted, no life lost, the visitor is told why.
- **Resolver cancelled** before submitting: back to letter guessing, nothing lost.
- **Keys that are not letters** (digits, punctuation) on a physical keyboard: ignored.
- **Signed-out visitor**: sees the games icon but only the sign-in invitation, never the list or a word.
- **Session expires mid-round**: the next guess is refused and the visitor is asked to sign in again; the round starts over afterwards.
- **Account without student access** (role user): plays exactly like a student.

## Requirements *(mandatory)*

### Functional Requirements

**Games area**

- **FR-001**: The site MUST have a **Juegos** area, separate from the courses, listing the available games; today the only game is "Adivina la palabra".
- **FR-002**: A games icon MUST appear immediately after the B2 course icon wherever the course icons appear next to the logo, visually separated from the course icons so it reads as its own section; the mobile menu MUST show a "Juegos" entry right after the courses.
- **FR-003**: Playing, the list of games and the list of words MUST be available only to signed-in accounts of any role (user, student, teacher). The games icon and menu entry MUST be shown to everyone; a signed-out visitor following them, or opening any games address, MUST get an invitation to sign in or register instead, and MUST NOT be able to obtain any word, description or guess result.
- **FR-004**: Each game MUST show its name, an icon, a one-sentence description and a short "how to play" summary.

**Game rules (fixed by the site)**

- **FR-005**: The rules of a game MUST be defined by the site and be the same for every instance; the teacher only supplies the content of an instance (for "Adivina la palabra": the word and its description).
- **FR-006**: A round of "Adivina la palabra" MUST show the word's description as the clue from the very start and for the whole round (no hint button, nothing to unlock), one hidden tile per letter, the number of lives left (starting at 6) and a keyboard with the 27 letters of the Spanish alphabet (A–Z and Ñ).
- **FR-007**: Guessing a letter MUST reveal every occurrence of it in the word; guessing a base vowel MUST also reveal its accented forms (A→Á, E→É, I→Í, O→Ó, U→Ú/Ü); N and Ñ MUST be treated as different letters.
- **FR-008**: A letter that is not in the word MUST cost exactly one life; a letter already tried in the round MUST NOT be accepted again and MUST NOT cost a life.
- **FR-009**: The keyboard MUST mark every tried letter as correct or wrong.
- **FR-010**: The round MUST end as **won** when all letters are revealed and as **lost** when no lives remain; at the end the full word MUST be shown (on a loss, the letters the visitor did not find MUST be visibly distinguished), and no further guesses accepted.
- **FR-010a**: During a round the visitor MUST be able to choose **Resolver** and submit the whole word. The answer MUST be compared ignoring upper/lower case, accents (Á=A … Ú=Ü=U) and leading/trailing spaces, while Ñ and N stay different. A right answer MUST win the round immediately; a wrong one MUST cost exactly 1 life (ending the round as lost if it was the last) and reveal nothing; the same wrong answer submitted again in the round MUST be ignored at no cost.
- **FR-011**: After a round ends, the visitor MUST be able to play the same word again or press **Siguiente**: when the word was opened from the list, it starts the next word of the list (or returns to the list after the last one); when it was opened at random, it starts another random word different from the one just played (if at least 2 words exist).
- **FR-012**: Letters MUST be guessable both with the on-screen keyboard and with a physical keyboard.
- **FR-013**: The word MUST NOT be obtainable by a visitor before the round ends (it must not be readable from the page or its data during play); only whether each guess is right, and where the letter sits, is revealed as the round goes.
- **FR-014**: Nothing about a visitor's rounds is stored; reloading starts a new round.
- **FR-014a**: A round MUST always be played against a single version of the word. If the teacher edits the word after the round started, the next guess MUST be refused, the player told the word has changed, and offered a new round, with no life lost.

**Game instances (teacher)**

- **FR-015**: The teacher MUST be able to create, edit, reorder and delete words of "Adivina la palabra" from the admin panel; nobody else may.
- **FR-016**: A word MUST contain 2–30 characters made only of Spanish letters (A–Z, Ñ, Á, É, Í, Ó, Ú, Ü, in either case), spaces and hyphens, with at least 2 letters; it is stored and shown in capitals.
- **FR-017**: A word's description MUST be 1–300 characters of plain text and is required.
- **FR-018**: Two words of the same game MUST NOT be equal ignoring case.
- **FR-018a**: There MUST be no limit on how many words a game holds; the player's list, **Palabra al azar** and the teacher's list MUST stay usable however many words there are.
- **FR-019**: Words MUST be shown to visitors in the teacher's order, as numbered cards showing only the letter count, below a more prominent **Palabra al azar** button that starts a randomly chosen word. Choosing at random MUST NOT reveal the word.
- **FR-020**: On local and test setups only, a sample word (MARIPOSA, with its description) MUST exist from the start so the game can be tried before the teacher adds words; it behaves like any other word (the teacher can edit or delete it). The live site MUST NOT contain it and starts with no words, showing the "no words yet" message until the teacher adds some.
- **FR-021**: The teacher MUST be able to play any word from the admin panel in the same way visitors do.

**Presentation**

- **FR-022**: The game screen MUST follow the site's look (colours, fonts, rounded cards), give immediate visual feedback on each guess (tile reveal, life lost) and remain fully usable on phones, tablets and desktops.
- **FR-023**: The game MUST be usable with a keyboard and a screen reader: keys have accessible names, the result of each guess and the end of the round are announced, and animations are skipped for visitors who prefer reduced motion.
- **FR-024**: Game screens MUST use the site's language switching like the rest of the site; the game's name "Adivina la palabra" and the words themselves stay in Spanish.

### Key Entities

- **Game**: a kind of play defined by the site (today only "Adivina la palabra"): name, icon, description, how-to-play summary and its fixed rules (e.g. 6 lives). Not created or edited by the teacher.
- **Word (instance of "Adivina la palabra")**: the text to guess (2–30 characters, capitals), its description (the clue, ≤ 300 characters) and its position in the game's list. Created and managed by the teacher.
- **Round**: one attempt by a visitor at a word — letters tried, whole-word answers tried, lives left, won/lost. Exists only while the visitor plays; never stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in visitor reaches a playable word from the home page in at most 3 clicks.
- **SC-002**: A visitor understands how to play without help: in testing, at least 9 out of 10 people start guessing letters within 15 seconds of opening a word.
- **SC-003**: Each guess gives visible feedback in under half a second.
- **SC-004**: The teacher can add a new word with its description and see it in the public list in under 1 minute.
- **SC-005**: On a 375-pixel-wide phone screen, the clue, all tiles of a 15-letter word, the lives and the whole keyboard are visible and usable without horizontal scrolling.
- **SC-006**: In no case can a visitor read the word from the page before finishing the round.
- **SC-007**: With 500 words in the game, the player's list and the teacher's list each open in under 2 seconds, and the teacher can move any word to any position in under 30 seconds.

## Assumptions

- **Hangman-style rules** (confirmed in Clarifications): guessing a hidden word letter by letter with a limited number of mistakes, the description acting as the clue, plus a whole-word **Resolver**. 6 lives is the classic, beginner-friendly amount. The lives are shown as a neutral indicator (e.g. hearts), not as a hanging figure, to keep the tone friendly for learners.
- **Accent-insensitive guessing**: students of Spanish often don't know or can't type accents; letting the base vowel reveal accented forms keeps the focus on vocabulary. Ñ stays separate because it is a distinct letter of the Spanish alphabet.
- **Signed-in only, but unrecorded** (access confirmed in Clarifications): no scores, history, leaderboard or progress tracking in this version, even though every player has an account.
- **No draft/publish or hidden state** for words (confirmed in Clarifications): a saved word is visible at once; to take one down the teacher deletes it. The teacher can play any saved word from the panel (FR-021).
- **Only one game** is built now; the Juegos area is designed to hold more games later, each with its own fixed rules and its own kind of instances.
- Words belong to the game as a whole, not to a course level, unit or lesson (confirmed in Clarifications); every player sees the same list, with no level badge or filter.
- The games icon is a new built-in icon in the same visual style as the four course icons.
- The sample word **MARIPOSA** ("Insecto con alas grandes y de colores que antes fue una oruga.") is the dummy word for testing requested by the user; it exists only on local and test setups (confirmed in Clarifications).
