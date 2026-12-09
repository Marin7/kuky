# Feature Specification: Optional Translations of Lesson Page Texts

> **Superseded by [spec 084 — page vocabulary cards](../084-page-vocabulary-cards/spec.md).** The whole-text translations described here were removed; `V62__page_vocabulary.sql` drops their columns (V61 stays in migration history). Kept for the record only.

**Feature Branch**: `082-lesson-text-translations`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Add optional translations to some texts from lessons, including the subtitle. The teacher could write a translation to Romanian/English if they want too. The students can then switch the language when viewing a certain page which contains translations"

## Overview

Lesson pages are written in Spanish. For beginners (A1/A2), an explanation, an instruction or a page subtitle in Spanish alone can be a wall: the learner does not know what the page is about or what an activity asks them to do. This feature lets Paula, **when she wants to**, add a **Romanian** and/or **English** translation next to the Spanish original of selected lesson texts — including the page **subtitle** (the description under the page title). Nothing changes for texts she does not translate.

A learner viewing a page that has at least one translation sees a small **language switch** in the lesson title line — a drop-down with country flags (Español, Română, English, each with its flag — only the languages that page actually has). Choosing Romanian or English shows the translated version of every translated text on the page in place of the Spanish one; texts without a translation stay in Spanish. Switching back to Spanish shows the original.

Typical uses: an A1 grammar explanation in a text block with a Romanian version; an activity instruction "Empareja cada palabra con su imagen" with "Potrivește fiecare cuvânt cu imaginea lui" for learners who are stuck; a page subtitle translated so the learner knows the topic before reading.

## Clarifications

### Session 2026-12-07

- Q: Which texts can be translated? → A: Page title, page subtitle, text blocks, activity instructions and explanations, and the flip-card front label and back text — each one optional individually, per language.
- Q: How long does the learner's language choice last? → A: For the whole lesson visit (it carries over to the lesson's other pages and resets to Spanish when another lesson is opened or the page is reloaded); the learner can switch back to Spanish at any time.
- Q: Where does the language switch sit? → A: In the lesson title line at the top, just left of the mute control and the close (X), as a compact drop-down showing country flags (🇪🇸 Spanish, 🇷🇴 Romanian, 🇬🇧 English).
- Q: Where does the teacher write translations in the builder? → A: Inside each existing editor (page details, text block, activity, flip card), a collapsible **Traducciones** section with Rumano / Inglés tabs under each translatable field; no separate whole-page translation view.
- Q: What happens to a translation when the Spanish original is edited later? → A: Nothing special — the translation is kept as it is; keeping it in step is the teacher's responsibility (no "outdated" tracking).
- Q: Can an optional text be translated when its Spanish original is empty? → A: No — a translation can only exist for a non-empty Spanish text; emptying the Spanish text makes the editor remove its translations on save (after a warning); the server refuses a translation for an empty text.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner switches a page to Romanian or English (Priority: P1)

A learner opens a lesson page. Because the page has translations, a language drop-down is visible in the lesson title line (left of the mute control and the close X), showing the Spanish flag. Opening it lists Spanish and the other languages available on that page, each with its flag and name. The learner chooses Romanian: the page subtitle, the translated text blocks and the translated activity instructions now read in Romanian; everything without a Romanian translation stays in Spanish, and the drop-down now shows the Romanian flag. The learner chooses Spanish again and sees the original.

**Why this priority**: Reading the translation is the whole value for learners; without it, the teacher's work is invisible.

**Independent Test**: Publish a page whose subtitle and one text block have a Romanian translation; open it signed out, switch to RO and back to ES, and confirm the right texts change and nothing else does.

**Acceptance Scenarios**:

1. **Given** a published page with no translated text, **When** it is shown, **Then** no language switch appears and the page looks exactly as today.
2. **Given** a published page with at least one Romanian translation and no English one, **When** it is shown, **Then** the language drop-down appears in the lesson title line, just left of the mute control (when present) and the close (X), showing the Spanish flag; opened, it offers the Spanish flag with Español and the Romanian flag with Română only.
3. **Given** a lesson just opened on a page with translations in both languages, **When** it is shown, **Then** the drop-down offers Español, Română and English, each with its flag, with Spanish selected.
4. **Given** Spanish is selected, **When** the learner chooses a translation language, **Then** every text on the page that has a translation in that language is shown in it, and every other text is shown in Spanish, without reloading the page and without losing anything the learner had done on it (typed answers, turned cards, activity results, audio state).
5. **Given** a translation language is selected, **When** the learner chooses Spanish, **Then** every text is shown in its Spanish original.
6. **Given** a text is shown translated, **Then** it is marked as written in that language for assistive technologies, and the switch is announced as a choice with its current value.
7. **Given** a signed-out visitor, **When** they open a page with translations, **Then** the switch works exactly as for a signed-in learner.

---

### User Story 2 - Teacher adds translations in the page builder (Priority: P1)

In the page builder, wherever a text can be translated (page title, page subtitle, text block, activity instruction and explanation, flip-card front label and back text), Paula sees, inside that text's existing editor (page details, text block, activity or flip card editor), a collapsible **Traducciones** section with two tabs: **Rumano** and **Inglés**. She writes either, both, or neither. A text block's translation is formatted text just like the original. The builder shows which blocks have translations, and **Vista previa** shows the language switch so she can check the result. Translations follow the draft/publish rules.

**Why this priority**: Without a way to write translations there is nothing to switch to; required for story 1.

**Independent Test**: In the builder, add a Romanian translation to the page subtitle and an English one to a text block, save, reload the builder and confirm both are kept; open Vista previa and switch languages; publish and check the public page.

**Acceptance Scenarios**:

1. **Given** the page details form, **When** the teacher writes a Romanian and/or English version of the subtitle and saves, **Then** they are kept and shown in the builder next time.
2. **Given** a text block editor, **When** the teacher writes a translation with the same formatting tools as the original (bold, italic, lists, headings, links) and saves, **Then** the translation is kept with its formatting.
3. **Given** a translatable text, **When** the teacher empties its translation and saves, **Then** that text has no translation in that language (it shows in Spanish when that language is chosen).
4. **Given** a published page, **When** the teacher adds, changes or removes a translation, **Then** visitors keep seeing the published version until **Publicar**, the page shows as having unpublished changes, and **Descartar cambios** restores the published translations.
5. **Given** **Vista previa** of a page with draft translations, **When** it opens, **Then** the language switch appears and switching shows the draft translations.
6. **Given** a block with at least one translation, **When** the builder shows its card, **Then** the card indicates which languages it is translated into (e.g. "RO · EN").
7. **Given** a translation longer than the limit of the original text type, **When** the teacher saves, **Then** the save is refused with a clear message, as for the original.

---

### User Story 3 - Translations of activity texts stay fair (Priority: P2)

Activities keep their answers secret until the learner answers. When the activity instruction is translated, the learner can read the instruction in Romanian/English; the explanation shown after a correct answer is shown in the selected language if it has a translation. Translation never reveals an answer before the learner has earned it.

**Why this priority**: Activity instructions are where beginners most often get stuck, but it builds on stories 1 and 2 and must not weaken the existing answer secrecy.

**Independent Test**: Translate an activity's instruction and explanation into Romanian; on the public page, select RO, check that the instruction is in Romanian, answer correctly and check the explanation appears in Romanian; inspect what the page received before answering and confirm no explanation (in any language) is present.

**Acceptance Scenarios**:

1. **Given** an activity whose instruction has a translation, **When** the learner selects that language, **Then** the instruction is shown translated.
2. **Given** an activity whose explanation has a translation in the selected language, **When** the learner answers correctly (or reveals the answer where that is allowed), **Then** the explanation is shown in the selected language; otherwise in Spanish.
3. **Given** any activity, **When** the page is loaded and before the learner answers correctly or reveals, **Then** neither the explanation nor its translations have been sent to the learner's browser.
4. **Given** the learner switches language after the explanation is shown, **Then** the explanation follows the switch like every other text.

---

### Edge Cases

- **Partially translated page**: only translated texts change; untranslated ones stay in Spanish. The switch is still shown.
- **Page whose only translations sit on blocks hidden from visitors** (non-playable activity, incomplete flip card, block missing from the published version): no language switch is shown, because nothing visible would change.
- **Spanish original edited after translating**: the translations are kept unchanged and are not flagged; the teacher updates them herself if needed.
- **Spanish original emptied** (optional texts: subtitle, activity instruction/explanation, flip-card front label): its translations are removed when the editor is saved; before saving, the editor warns that the translations of that text will be removed. A translation can never be written for an empty Spanish text (its **Traducciones** section is unavailable while the original is empty).
- **Translation equal to the original or only whitespace**: whitespace-only counts as no translation; otherwise it is kept as written.
- **Switching page within the lesson**: the chosen language carries over (previous/next page, page-number pills, Continuar) for the rest of the lesson visit; opening another lesson (including via Continuar to the next lesson) or reloading starts in Spanish again.
- **Next page has no translation in the chosen language**: it shows in Spanish, but the choice is kept — the next page of the same lesson that has that language shows it translated. If that page has a switch, it shows the remembered language as selected only when it offers it; otherwise Spanish is shown selected.
- **Page without any translation in the middle of a lesson**: no switch is shown, all its texts are Spanish, and the remembered choice still applies to later pages of the lesson.
- **Theory lessons**: the single scrollable page works the same way; the drop-down sits in the same lesson title line.
- **Flag images**: the flags are images drawn by the site, not emoji, so they look the same on Windows, macOS and phones. Each option still shows its language name (and the closed drop-down has an accessible name), so the choice never depends on the flag alone.
- **Rich-text safety**: translated text blocks follow exactly the same safety rules as the originals (only allowed formatting, only safe links).
- **Flip cards**: a translated front label or back text follows the switch whether the card currently shows its front or its back; switching never turns a card. A picture back has no text to translate. Attaching a translation never makes an incomplete card complete.
- **Group children**: translatable blocks inside a group can be translated and switch the same way.
- **Answers and labels the learner must match**: button labels, text-box labels used as answers, accepted answers and matching items are not translated (they are the Spanish content being learned) — see scope below.
- **Audio**: switching language never changes, stops or starts a clip.
- **Progress**: switching language never affects Continuar or progress.
- **Phones**: the closed drop-down shows only the current flag, so it fits in the lesson title line without pushing the close (X) icon or the mute control off the line.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add, edit and remove an optional **Romanian** and an optional **English** translation for each translatable text of a lesson page, independently per language. Spanish remains the original and is always required where it is required today.
- **FR-002**: Translatable texts MUST be exactly: the page title, the page subtitle (description), each text block, each activity's instruction and explanation (all activity kinds), and each flip card's front label and back text. Every one of them is optional **individually** and **per language**: the teacher may translate any subset, e.g. only one text block into Romanian, and leave every other text untranslated. The lesson title and lesson description are not translatable in this feature. On theory lessons the page title is not shown to visitors, so the builder does not offer its translation.
- **FR-003**: A translation MUST obey the same length and content rules as its original (a text block translation is formatted text with the same allowed formatting and link rules; plain texts stay plain and within the same character limits). A whitespace-only translation MUST be treated as no translation. A translation MUST only exist for a non-empty Spanish original. When the teacher empties an original that has translations, the editor MUST warn her and save without that text's translations. The server MUST refuse any translation sent for an empty original.
- **FR-004**: Translations MUST follow the existing draft/publish rules: changing a translation marks the page as having unpublished changes; visitors see only published translations; **Publicar** and **Descartar cambios** include translations; **Vista previa** shows draft translations.
- **FR-005**: A page shown to a visitor MUST show a **language switch** if and only if at least one text visible on it has a translation; the switch MUST offer Spanish plus exactly the translation languages present among the page's visible texts.
- **FR-005a**: The language switch MUST be a compact drop-down in the lesson title line, just left of the mute control (when present) and the close (X) — on regular and theory lessons and in **Vista previa**. Closed, it shows a small flag image of the selected language (Spain for Spanish, Romania for Romanian, United Kingdom for English), drawn by the site so it looks the same on every system; open, it lists each offered language with its flag and its name in that language (Español, Română, English). The flag MUST never be the only way to tell the options apart.
- **FR-006**: Spanish MUST be selected when a lesson is opened; within the lesson visit the selected language follows FR-010.
- **FR-007**: Choosing a language MUST show every visible text that has a translation in that language translated and every other text in Spanish, immediately and without losing the learner's in-page state (typed text, selections, placements, turned cards, check results, audio mute state).
- **FR-008**: Translations of activity explanations MUST be released only together with the explanation itself (after a correct answer or an allowed reveal); no translation MUST ever reveal an answer or anything currently kept from visitors.
- **FR-009**: Texts that are themselves the language being practised — button labels, text-box labels, accepted answers, matching/drag items — MUST NOT be translatable in this feature.
- **FR-010**: The learner's language choice MUST last for the current **lesson visit**: it carries over to every other page of the same lesson, and resets to Spanish when another lesson is opened or the page is reloaded. The learner MUST be able to switch back to Spanish (or to another offered language) at any time on any page that shows the switch. The choice is never stored on the server and never shared between visitors.
- **FR-011**: Switching language MUST NOT affect progress, Continuar gating, activity checks or audio.
- **FR-012**: Signed-out visitors MUST have the language switch exactly like signed-in learners.
- **FR-013**: The language switch MUST be keyboard-operable and announced with its current value; translated texts MUST be marked with their language for assistive technologies.
- **FR-014**: In the builder, each block card with translations MUST indicate which languages it has.
- **FR-014a**: Translations MUST be written inside the existing editors (page details form, text block editor, activity editors, flip card editor): each translatable field gets a collapsible **Traducciones** section with **Rumano** / **Inglés** tabs, collapsed by default when the field has no translation and showing which languages are filled when collapsed. Translations are saved together with the rest of that editor. There is no separate whole-page translation view.
- **FR-015**: Pages without any translation MUST look and behave exactly as today.

### Key Entities

- **Translatable text**: an existing Spanish text of a lesson page (subtitle, text block, …) that may carry translations.
- **Translation**: the Romanian or English version of one translatable text — same kind of content as its original (plain or formatted); belongs to the page's draft and, once published, its published version.
- **Selected language** (not stored on the server): which language the visitor is currently reading — Spanish, Romanian or English.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can add a Romanian translation to a page subtitle and one text block in under 2 minutes.
- **SC-002**: Switching language updates every translated text on the page in under half a second, with no page reload.
- **SC-003**: 100% of in-page learner state (typed answers, turned cards, activity results) survives a language switch.
- **SC-004**: Pages with no translations show no visible or behavioural change.
- **SC-005**: No activity explanation or answer, in any language, is available to a learner before they answer correctly or are allowed to reveal it.

## Assumptions

- The original language of every lesson text is Spanish; the only translation languages are Romanian and English (the site targets Romanian students; English is the common second language). Adding more languages is out of scope.
- The switch **replaces** the Spanish text with the translation rather than showing both side by side; switching back to ES shows the original. A side-by-side/bilingual view is out of scope.
- Translations are written by the teacher; machine translation is out of scope.
- The site's own interface (buttons such as Continuar, Comprobar, messages) stays in its current language; only teacher-written lesson texts are translated.
- Pictures, audio clips and image alt text are not translated in this feature.
- Translations are not linked to a version of the original: editing the Spanish text never changes or flags its translations — the only exception is emptying an optional Spanish text, which removes its translations (FR-003).
- Homework, quizzes, presentations, courses and units are out of scope.
