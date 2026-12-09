# Feature Specification: Page Vocabulary Cards (replaces whole-text translations)

**Feature Branch**: `084-page-vocabulary-cards`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Change the translation system from Lessons. Instead of translating the whole text, let's add specific words which can be translated. The words will appear at the bottom of the page and the teacher will add them in the control panel. It will be nice to hide the words behind some flashing cards having the Romanian and US flags representing the language we are translating to"

## Overview

Spec 082 let Paula translate whole lesson texts (page title/subtitle, text blocks, activity instructions and explanations, flip-card texts) into Romanian and English, with a language drop-down that swapped the Spanish text for the translation. In practice this gives the learner the whole meaning at once and takes them out of Spanish.

This feature **replaces** that system with a much lighter one: a per-page **vocabulary list**. Paula picks the specific Spanish words or short expressions of a page that a learner may not know and, for each, writes its Romanian and/or English translation in the page builder. Learners see the list at the **bottom of the page**: each Spanish word is shown, and its translations are **hidden behind small flash cards** — one with the **Romanian flag**, one with the **United States flag**. Clicking (or tapping) a flag card turns it over to reveal the translation in that language; clicking again turns it back. The rest of the page always stays in Spanish.

Typical use: an A1 page about the house lists *la cocina*, *el dormitorio*, *el pasillo*; a learner who does not remember *pasillo* turns its Romanian card and reads *hol*.

## Clarifications

### Session 2026-12-09

- Q: What does a vocabulary row show before the learner clicks anything? → A: The Spanish word stays visible, with a Romanian flag card and a US flag card next to it; each card flips on its own to show that language's translation.
- Q: What happens to translations written with the spec 082 system? → A: They are discarded (not kept hidden, not converted); the old language drop-down is removed entirely and Paula re-enters any words she wants as vocabulary.
- Q: Where in the page builder does Paula manage a page's vocabulary? → A: In a **Vocabulario** section at the bottom of the builder, below the content blocks, edited inline: one row per word (Spanish, Romanian, English fields) with up/down and delete.
- Q: Is the learner's Vocabulario section open by default? → A: No — it is collapsed under a "Vocabulario (N)" toggle the learner opens; it starts closed on every page visit (also on revisits and reloads).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner reveals the translation of a word (Priority: P1)

A learner reads a lesson page. Below the page content there is a collapsed **Vocabulario (N)** toggle; opening it lists the words the teacher chose, in her order. Each row shows the Spanish word and, next to it, a flag card for each language it has a translation in (Romanian flag, United States flag). The learner taps the Romanian card of *el pasillo*: it turns over and shows *hol*. Tapping it again hides the translation. Nothing else on the page changes.

**Why this priority**: Seeing the hidden translation is the whole value for learners.

**Independent Test**: Publish a page with three vocabulary words (one with both translations, one Romanian only, one English only); open it signed out, turn each card and check the right translation appears and turns back, and that the rest of the page is untouched.

**Acceptance Scenarios**:

1. **Given** a published page with vocabulary words, **When** it is shown, **Then** a collapsed "Vocabulario (N)" toggle appears after all of the page's content blocks, with N the number of words; **When** the learner opens it, **Then** it lists every word in the teacher's order, each with its Spanish text visible and its translations hidden; activating the toggle again closes the list.
2. **Given** the learner opened the Vocabulario list, **When** they move to another page, come back, or reload, **Then** the list is collapsed again and every card is face down.
3. **Given** a word with a Romanian and an English translation, **When** it is shown, **Then** it has two cards: one showing the Romanian flag, one showing the United States flag, both face down (translation hidden).
4. **Given** a word with only one translation, **When** it is shown, **Then** only that language's card is shown for it.
5. **Given** a face-down card, **When** the learner activates it (click, tap, Enter or Space), **Then** it turns over with a short flip animation and shows the translation; activating it again turns it back to the flag.
6. **Given** several cards, **When** the learner turns one, **Then** no other card turns, and turned cards stay as they are until the learner turns them back or leaves the page.
7. **Given** a page without vocabulary words, **When** it is shown, **Then** no Vocabulario section appears and the page looks exactly as it would without this feature.
8. **Given** a signed-out visitor, **When** they open a page with vocabulary, **Then** the cards work exactly as for a signed-in learner.

---

### User Story 2 - Teacher manages a page's vocabulary in the page builder (Priority: P1)

In the page builder (control panel), Paula has a **Vocabulario** section at the bottom, below the content blocks, where each word is an inline row. She adds a word: the Spanish word or expression, plus a Romanian and/or an English translation. She can edit a word, delete it, and move it up or down. The list follows the page's draft/publish rules, and **Vista previa** shows it as learners will.

**Why this priority**: Without a way to add words there is nothing for learners to see; required for story 1.

**Independent Test**: In the builder, add three words, reorder them, edit one, delete one, reload the builder and confirm the list is kept; open Vista previa and turn the cards; publish and check the public page.

**Acceptance Scenarios**:

1. **Given** the page builder, **When** the teacher adds a word with its Spanish text and at least one translation and saves it, **Then** it is appended at the end of the page's vocabulary list and kept after a reload.
2. **Given** an attempt to save a word with no Spanish text, or with neither a Romanian nor an English translation, **When** the teacher saves, **Then** the save is refused with a clear message saying what is missing.
3. **Given** an attempt to add a Spanish word that already exists in the page's list (ignoring upper/lower case, surrounding spaces and repeated inner spaces; accents count), **When** the teacher saves, **Then** the save is refused with a message that the word is already in the list.
4. **Given** an existing word, **When** the teacher edits any of its texts, removes one of its two translations, deletes the word, or moves it up/down, **Then** the change is kept and the list order stays without gaps.
5. **Given** a page that already has the maximum number of words, **When** the teacher tries to add another, **Then** adding is refused with a message naming the limit.
6. **Given** a published page, **When** the teacher saves a change to the list (adds, edits, reorders or deletes a word), **Then** visitors keep seeing the published list until **Publicar**, the page shows as having unpublished changes, and **Descartar cambios** restores the published list.
7. **Given** **Vista previa** of a page with draft vocabulary, **When** it opens, **Then** the Vocabulario section shows the draft words with working flag cards.

---

### User Story 3 - The old whole-text translations are gone (Priority: P2)

Everything spec 082 added for learners and the teacher is removed: the flag drop-down in the lesson title line, the translated versions of titles, subtitles, text blocks, activity instructions/explanations and flip-card texts, the **Traducciones** sections in the builder editors and the "RO · EN" badges on block cards. Lesson pages always show their Spanish texts.

**Why this priority**: Keeping two translation systems would confuse both Paula and learners, but the new vocabulary (stories 1–2) delivers value even before the cleanup.

**Independent Test**: Open a page that had spec 082 translations: no language drop-down appears and every text is in Spanish; open each editor in the builder and confirm there is no Traducciones section and no translation badge.

**Acceptance Scenarios**:

1. **Given** any lesson page (regular, theory or Vista previa), **When** it is shown, **Then** there is no language drop-down in the lesson title line and every text is shown in Spanish.
2. **Given** any editor in the page builder (page details, text block, activity, flip card), **When** it opens, **Then** it has no Traducciones section, and no block card shows a translation badge.
3. **Given** a correct answer or a reveal on an activity, **When** its explanation is shown, **Then** it is shown in Spanish only.
4. **Given** translations written under spec 082, **When** this feature is released, **Then** they are no longer kept or shown anywhere (they are not turned into vocabulary words).

---

### Edge Cases

- **Theory lessons**: the single scrollable page shows the Vocabulario section at its end, after all content.
- **Page whose blocks are all hidden from visitors** (e.g. only non-playable activities) but which has vocabulary: the Vocabulario section is still shown.
- **Draft page never published**: its vocabulary is visible only in the builder and Vista previa.
- **Long words or expressions**: wrap inside their row/card instead of overflowing; cards keep a readable size on phones.
- **Phones**: rows stack so the Spanish word and its cards stay readable on a narrow screen; the section never hides the bottom navigation bar or vice versa (the page scrolls).
- **Page navigation**: the Vocabulario list collapses again and turned cards reset to face down when the learner moves to another page or comes back to this one, and on reload.
- **Reduced motion**: when the learner's system asks for reduced motion, cards change face without the flip animation.
- **Same word on several pages**: each page has its own list; nothing is shared between pages.
- **Deleting a page or lesson**: its vocabulary goes with it. Moving a lesson to another unit keeps its pages' vocabulary.
- **Progress and activities**: turning a vocabulary card never affects Continuar, progress, activity checks or audio; vocabulary cards are not flip-card blocks and are not required before Continuar.
- **Translation equal to the Spanish word**: allowed (some words are the same); a whitespace-only translation counts as no translation.

## Requirements *(mandatory)*

### Functional Requirements

#### Vocabulary words

- **FR-001**: Each lesson page MUST be able to hold an ordered list of **vocabulary words**, from 0 up to **20**. None are created automatically.
- **FR-002**: A vocabulary word MUST have a Spanish text (a word or short expression, 1–60 characters, plain text, trimmed) and an optional Romanian and an optional English translation (each 0–60 characters, plain text, trimmed); at least one of the two translations MUST be present. A whitespace-only translation counts as absent.
- **FR-003**: Spanish texts MUST be unique within a page, ignoring case and surrounding spaces; repeated inner spaces count as one, and accents count (*papá* and *papa* are different words).
- **FR-004**: The teacher MUST be able to add a word (appended last), edit any of its texts, delete it, and move it up or down; positions MUST stay contiguous. Only the teacher (admin) can change vocabulary.
- **FR-005**: Vocabulary MUST be managed in the page builder of the control panel, in a **Vocabulario** section at the bottom of the builder, below the content blocks, on regular and theory lessons alike. Words are edited **inline**: one row per word with its Spanish, Romanian and English fields, up/down and delete controls, and an add control that appends a new empty row. Each row is saved on its own (into the page's draft); a row with unsaved edits counts as unsaved changes for the builder's existing leave-page guard and for **Publicar** (disabled while edits are unsaved). Deleting a word asks for confirmation.
- **FR-006**: Vocabulary MUST follow the existing draft/publish rules: every save that changes the saved list (adding, editing, deleting or reordering a word) marks the page as having unpublished changes, while saving a word unchanged does not; visitors see only the published list; **Publicar** and **Descartar cambios** include the vocabulary; **Vista previa** shows the draft list.
- **FR-007**: Deleting a page MUST delete its vocabulary; moving or reordering pages and lessons MUST keep it.

#### Learner view

- **FR-008**: A page with at least one published vocabulary word MUST show a **Vocabulario** section after all of its content, before the page navigation; a page with none MUST show nothing new. The section MUST start **collapsed**, showing only a toggle labelled "Vocabulario (N)" (N = number of words); activating it opens the list, activating it again closes it. The toggle MUST be keyboard-operable and announce whether it is open. It starts closed on every page visit — moving to another page, coming back, or reloading closes it again; the choice is never stored.
- **FR-009**: Each word MUST be shown with its Spanish text visible and one **flag card** per language it has a translation in: the **Romanian flag** for Romanian, the **United States flag** for English, always in that order. A card starts face down (flag visible, translation hidden).
- **FR-010**: Activating a card (click, tap, Enter, Space) MUST turn it over with a short flip animation to show the translation, and activating it again MUST turn it back; each card turns independently. Reduced-motion preferences MUST be honoured (no animation).
- **FR-011**: Card state is page-visit state only: it MUST reset when the learner leaves the page, returns to it or reloads, and MUST never be sent to or stored on the server.
- **FR-012**: Flags MUST be images drawn by the site (not emoji) so they look the same on every system, and MUST never be the only cue: each card MUST have an accessible name naming the language and the word (e.g. "Traducción al rumano de «el pasillo»"), announce whether it is turned, and the revealed translation MUST be marked with its language for assistive technologies.
- **FR-013**: Vocabulary MUST behave the same for signed-in and signed-out visitors, and MUST NOT affect Continuar gating, progress, activity checks or audio.
- **FR-014**: Vocabulary translations are not secret: a published page MAY deliver them to the browser with the page.

#### Removal of whole-text translations (spec 082)

- **FR-015**: The language drop-down in the lesson title line MUST be removed from public lesson pages, theory lessons and Vista previa.
- **FR-016**: Translations of page titles, subtitles, text blocks, activity instructions and explanations, and flip-card texts MUST no longer be stored, published or returned — if a request still sends them they are ignored, never stored; activity explanations are returned in Spanish only.
- **FR-017**: The builder MUST no longer show Traducciones sections in any editor nor translation badges on block cards.
- **FR-018**: Existing spec 082 translations MUST be permanently discarded when this feature is released — not kept in hidden storage and not converted into vocabulary words.

### Key Entities

- **Vocabulary word**: belongs to one lesson page; Spanish text, optional Romanian translation, optional English translation (at least one), position in the page's list. Exists in the page's draft and, once published, in its published version.
- **Flag card**: the learner-side face-down card for one translation of one word; its turned/unturned state lives only in the visitor's current page view.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can add five vocabulary words with their translations to a page in under 3 minutes.
- **SC-002**: A learner reveals a word's translation with a single click or tap, and it appears within half a second.
- **SC-003**: Pages without vocabulary words show no visible or behavioural change apart from the removal of the old language drop-down.
- **SC-004**: After release, no lesson page, editor or public response shows or carries a spec 082 translation.
- **SC-005**: In a usability check, a learner can tell which card reveals Romanian and which reveals English without instructions (flag plus accessible name), on desktop and on a phone.

## Assumptions

- "Flashing cards" means **flash cards that flip** to reveal the hidden translation, in the same spirit as the existing flip-card blocks; there is no blinking or attention-grabbing animation.
- English is represented by the **United States flag**, as the user asked (spec 082 used the United Kingdom flag; that drop-down is removed).
- Spec 082 was built on the `release/v2` line and is not yet relied on in production, so discarding its translations (FR-018) loses no content Paula needs; any word she wants to keep she re-enters as vocabulary.
- Vocabulary words are plain text (no formatting, links, pictures or audio) and are written by the teacher; machine translation is out of scope.
- The words are not linked to where they appear in the page's texts (no highlighting or tooltips inside the text); the list is a separate section at the bottom.
- Limits (20 words per page, 60 characters per text) are chosen to keep the section short under a page; they can be revisited.
- The site's own interface labels (e.g. the "Vocabulario" heading) follow the site's existing interface language; homework, quizzes, presentations, courses and units are out of scope.
