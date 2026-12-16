---
description: "Task list for 094 — \"¿Ser o estar?\" (choice-sort kinds)"
---

# Tasks: "¿Ser o estar?" game (second kind of the two-box sorting game)

**Input**: Design documents from `specs/094-ser-estar-game/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R11), data-model.md, contracts/api.md, quickstart.md

**Tests**: Included, following the repo's convention for the games (specs 091–093):
- pure unit tests `ChoiceSortRulesTest` (renamed from `GenderSortRulesTest`) and `GameTextTest`, which run locally;
- `GuessWordRulesTest` and `LetterWheelRulesTest` must stay green;
- `ChoiceSortIntegrationTest` (renamed), which runs in CI against Postgres and is skipped locally.

**Organization**: Tasks are grouped by user story:
- US1 Play "¿Ser o estar?" (P1)
- US2 "¿El o la?" keeps working (P1)
- US3 Catalog and kind isolation (P2)
- US4 Teacher manages ser/estar sets (P2)

**Comment rule**: when a comment cites this feature, write **"spec 094"**. Comments about behaviour that is unchanged from spec 093 may keep "spec 093".

**Rename rule**: rename files with `git mv` (history kept) before editing them. The full rename map is in research.md R4.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 from spec.md

## Path Conventions

- Back-end package: `back-end/src/main/java/com/kuky/backend/games/` (shortened to `games/` below)
- Back-end tests: `back-end/src/test/java/com/kuky/backend/games/`
- Front end: `front-end/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The migration and the renamed error codes every story uses.

- [X] T001 Create `back-end/src/main/resources/db/migration/V70__choice_sort_kinds.sql` (data-model.md "V70 steps"; research R1). Do **not** edit V69.
  - Add a header comment: spec 094; the table becomes the store of every two-box sorting kind; existing rows become `GENDER`; the item JSON keys are renamed.
  - `ALTER TABLE gender_sort_sets RENAME TO choice_sort_sets`, then `ALTER TABLE choice_sort_sets RENAME COLUMN words TO items`.
  - Rename every constraint to the new table/column names. The pkey index follows its constraint. These names were checked on the dev database (PostgreSQL 18 names NOT NULL constraints too). CI's database is also built by Flyway, so the names there are the same.
    ```sql
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_pkey               TO choice_sort_sets_pkey;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_topic_check        TO choice_sort_sets_topic_check;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_words_check        TO choice_sort_sets_items_check;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_id_not_null        TO choice_sort_sets_id_not_null;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_topic_not_null     TO choice_sort_sets_topic_not_null;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_words_not_null     TO choice_sort_sets_items_not_null;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_display_order_not_null TO choice_sort_sets_display_order_not_null;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_created_at_not_null TO choice_sort_sets_created_at_not_null;
    ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_updated_at_not_null TO choice_sort_sets_updated_at_not_null;
    ```
  - `ADD COLUMN kind TEXT NOT NULL DEFAULT 'GENDER'`, then `ALTER COLUMN kind DROP DEFAULT`, then `ADD CONSTRAINT choice_sort_sets_kind_check CHECK (kind IN ('GENDER','SER_ESTAR'))`.
  - Rewrite every row's `items` with the `jsonb_agg(jsonb_build_object('id',e->'id','text',e->'word','choice',e->'article','hint',e->'hint','note',e->'note') ORDER BY o) FROM jsonb_array_elements(items) WITH ORDINALITY x(e,o)` update from data-model.md. Do not touch `updated_at`.
  - `DROP INDEX gender_sort_sets_display_order_idx`, then `CREATE INDEX choice_sort_sets_kind_order_idx ON choice_sort_sets (kind, display_order)` (not unique; the comment says why, as in V69).
- [X] T002 [P] `git mv` the exceptions and rename their codes:
  - `games/exception/GenderSortSetNotFoundException.java` → `ChoiceSortSetNotFoundException.java` (code `CHOICE_SORT_SET_NOT_FOUND`, message still "Esta lista ya no existe.");
  - `games/exception/GenderSortSetChangedException.java` → `ChoiceSortSetChangedException.java` (code `CHOICE_SORT_SET_CHANGED`, "Esta lista ha cambiado.").
- [X] T003 Update the two handlers in `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java` to the renamed classes and codes (404 / 409). Depends on T002.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The rename of spec 093's code to the kind-aware "choice sort", with only the `GENDER` kind wired. When this phase is done the app builds and "¿El o la?" plays at its new API paths. Every story builds on it.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Back end

- [X] T004 [P] In `games/model/GameKind.java`, rename `GENDER_SORT("gender-sort")` → `CHOICE_SORT("choice-sort")`. The Javadoc should say that the choice-sort game has kinds, each shown as its own game (spec 094).
- [X] T005 [P] Create `games/model/ItemFormat.java`: enum `WORD`, `GAP_SENTENCE`, with Javadoc for each rule (data-model.md `ItemFormat` table). `GAP_SENTENCE` normalization is added in US1; for now the enum only names the formats.
- [X] T006 [P] Create `games/model/SortKind.java`. Each constant holds `slug`, `List<String> choices` (left, right) and `ItemFormat format`. Start with `GENDER("gender", List.of("EL","LA"), ItemFormat.WORD)` only; `SER_ESTAR` is added in T024.
  - Add `static Optional<SortKind> fromSlug(String)` (exact match; null/unknown → empty) and `boolean isChoice(String)`.
  - The Javadoc gives the extension recipe from research R6.
- [X] T007 Delete `games/model/Article.java`. `git mv games/model/GenderSortWord.java` → `ChoiceSortItem.java`, making it `record ChoiceSortItem(UUID id, String text, String choice, String hint, String note)`. `git mv games/model/GenderSortSet.java` → `ChoiceSortSet.java`, making it `record ChoiceSortSet(UUID id, SortKind kind, String topic, List<ChoiceSortItem> items, int displayOrder, Instant createdAt, Instant updatedAt)` with `version()` unchanged and `item(UUID)`. Depends on T006.
- [X] T008 `git mv games/service/GenderSortRules.java` → `ChoiceSortRules.java` and make it kind-aware (data-model.md "Set-level validation"):
  - Constants: `MIN_ITEMS = 10`, `MAX_ITEMS = 60`, `TOPIC_MAX = 60`, `WORD_MAX = 30`, `SENTENCE_MAX = 120`, `HINT_MAX = 40`, `NOTE_MAX = 150`.
  - `record ItemInput(String id, String text, String choice, String hint, String note)`.
  - `List<ChoiceSortItem> normalizeItems(SortKind kind, List<ItemInput> rows)` normalizes the text through a private `normalizeText(kind.format(), raw)`: `WORD` → `GameText.normalizeWordText(raw, 1, WORD_MAX, 1).toLowerCase(ROOT)` exactly as before; `GAP_SENTENCE` → throws `UnsupportedOperationException` until T025.
  - The choice must satisfy `kind.isChoice(trimmed upper-case choice)`; otherwise the row prefix plus "elige el o la." (GENDER) / "elige ser o estar." (SER_ESTAR), built from `kind.choices()` lower-cased.
  - The row noun is "Palabra"/"palabras" for `WORD` and "Frase"/"frases" for `GAP_SENTENCE`. It is used in the per-row prefix, the count message ("Una lista necesita entre 10 y 60 frases (tiene N).") and the duplicate message.
  - `duplicateKey` is unchanged.
  - `judge(ChoiceSortSet set, String itemId, String choice)` returns `Judgement(boolean correct, String choice, String note)`. A missing/unknown item → IAE "Esa frase/palabra no es de esta lista."; a choice not in `set.kind()` → IAE "Elige el o la." / "Elige ser o estar." (→ 422).
  - Keep the Javadoc mirror note, pointing to `front-end/src/lib/choiceSort.ts`.
- [X] T009 `git mv games/repository/GenderSortSetRepository.java` → `ChoiceSortSetRepository.java`:
  - Table `choice_sort_sets` and column `items`. `WordJson` → `record ItemJson(String id, String text, String choice, String hint, String note)`. Read `kind` with `SortKind.valueOf`.
  - Every query takes `SortKind kind` and filters `WHERE kind = :kind`: `findAllOrdered(kind)`, `findById(kind, id)`, `count(kind)`, `insert(kind, topic, items, order)` (writes `kind`), `update(kind, id, …)`, `shiftRange(kind, …)`, `setOrder(kind, …)`, `delete(kind, id)`, `compactAfter(kind, order)`.
  - `lockOrder(kind)` → `SELECT pg_advisory_xact_lock(hashtextextended('choice-sort-order:' || :kind, 0))` (research R2).
- [X] T010 [P] Rename the DTOs with `git mv` and change their fields (contracts/api.md):
  - `GenderSortListItem` → `ChoiceSortListItem(UUID id, int number, String topic, int itemCount)`
  - `GenderSortWordCardDto` → `ChoiceSortCardDto(UUID id, String text, String hint)`
  - `GenderSortStartResponse` → `ChoiceSortStartResponse(UUID id, SortKind kind, int number, int total, String topic, List<ChoiceSortCardDto> items, String version)`
  - `SortRequest(@NotBlank version, @NotBlank itemId, @NotBlank(message="Elige una respuesta.") String choice)`
  - `SortResponse(boolean correct, String choice, String note)`
  - `RevealedWordDto` → `RevealedItemDto(UUID id, String choice, String note)`; `RevealResponse(List<RevealedItemDto> items)`
  - `GenderSortWordDto` → `ChoiceSortItemDto(String id, String text, String choice, String hint, String note)` with `of(ChoiceSortItem)`
  - `GenderSortAdminResponse` → `ChoiceSortAdminResponse(UUID id, SortKind kind, int position, String topic, int itemCount, List<ChoiceSortItemDto> items, Instant updatedAt)`
  - `SaveGenderSortSetRequest` → `SaveChoiceSortSetRequest(String topic, List<ChoiceSortItemDto> items)`, with no kind
  - `MoveGenderSortSetRequest` → `MoveChoiceSortSetRequest`
- [X] T011 `git mv games/service/GenderSortService.java` → `ChoiceSortService.java`:
  - `list(String kindSlug)`, `start(kindSlug, id)`, `sort(kindSlug, id, req)`, `reveal(kindSlug, id, req)`.
  - A private `kind(slug)` maps an unknown slug to `ChoiceSortSetNotFoundException`. `load(kind, id)` → `repository.findById(kind, uuid)`, so another kind's set is a 404.
  - `total` = `repository.count(kind)`. The behaviour is otherwise unchanged (still read-only).
  - Depends on T007–T010.
- [X] T012 `git mv games/service/GenderSortAdminService.java` → `ChoiceSortAdminService.java`. Each method takes `kindSlug` and resolves it as in T011; `get`/`update`/`move`/`delete` load with `findById(kind, id)`. The lock, count, shift and compact calls pass the kind. `create` inserts with that kind. Requests carry no kind (research R3).
- [X] T013 `git mv` the controllers:
  - `GenderSortController` → `ChoiceSortController` at `@RequestMapping("/api/v1/games/choice-sort/{kind}")`, with `@PathVariable String kind` on each method;
  - `GenderSortAdminController` → `ChoiceSortAdminController` at `/api/v1/admin/games/choice-sort/{kind}/sets`. Path ids become `String`, parsed leniently in the service like the player paths, so a malformed id is a 404.
  - Javadocs say spec 094 and list the kinds. `SecurityConfig` doesn't change; confirm that both prefixes are already matched.
- [X] T014 `git mv` the tests:
  - `GenderSortRulesTest` → `ChoiceSortRulesTest.java`: port every case to `ChoiceSortRules` with `SortKind.GENDER`, choices `"EL"`/`"LA"` and `text` fields, plus a test that a choice `"ESTAR"` on GENDER is refused;
  - `GenderSortIntegrationTest` → `ChoiceSortIntegrationTest.java`: paths `/api/v1/games/choice-sort/gender/sets` and `/api/v1/admin/games/choice-sort/gender/sets`, table `choice_sort_sets`, renamed JSON fields, `CHOICE_SORT_*` codes. An unknown article is now `"choice":"XX"` → **422** (it used to be 400).
  - Run `./gradlew test --tests '*ChoiceSortRulesTest'` and make it green.

### Front end

- [X] T015 `git mv front-end/src/lib/genderSort.ts` → `lib/choiceSort.ts` and generalize it (data-model.md, contracts/api.md):
  - `type SortKind = "GENDER" | "SER_ESTAR"`.
  - `SORT_KINDS: Record<SortKind, KindConfig>` with `apiSlug`, `routeSlug`, `choices: [string, string]`, `labels: Record<choice, string>` (lower-case display), `keys: Record<choice, string[]>` (`ArrowLeft`/`e`, `ArrowRight`/`l`), `format: "WORD" | "GAP_SENTENCE"`, `pastePrefixes`, `i18nKey: "genderSort" | "serEstar"` and box colour classes (sky/pink for GENDER). Add only GENDER now; the SER_ESTAR entry comes in T027.
  - API functions take `kind` and build `/games/choice-sort/${SORT_KINDS[kind].apiSlug}/sets…` and `/admin/games/choice-sort/…/sets…`, with renamed types and fields (`items`, `text`, `itemId`, `choice`, `itemCount`).
  - Rename the limit constants (`CHOICE_SORT_MIN_ITEMS` etc., plus `WORD_MAX = 30`, `SENTENCE_MAX = 120`). Keep `DURATION_CHOICES`, `MISTAKE_MS` and `shuffle` as they are.
  - `choiceLabel(kind, choice)`.
  - `completeItem(kind, text, choice)`: WORD → `label + " " + text`. It returns parts (`{before, label, after}`) so the label can be highlighted.
  - `validateRows(kind, rows)` and `parsePasted(kind, text)` keep today's WORD behaviour, with `RowProblem` renamed per data-model.md (`textEmpty`, `textChars`, `textLength`, `textEdges`, `choice`, …). The unrecognized entries carry `reason: "prefix" | "gap"`.
  - `ChoiceSortDraft` replaces `GenderSortDraft` (`text`, `choice`).
  - Keep the header comment's mirror note, pointing to `ChoiceSortRules.java`.
- [X] T016 `git mv front-end/src/lib/useGenderSortRound.ts` → `lib/useChoiceSortRound.ts`. It takes `kind`; uses `choice` instead of `article`; builds announcements and the mistake text from `completeItem` as plain text; uses the renamed API calls. Depends on T015.
- [X] T017 [P] Create `front-end/src/components/games/ItemText.tsx`: props `kind`, `text`, optional `choice`. With no choice it renders the text, and for `GAP_SENTENCE` the `___` becomes the blank: an inline-block bottom-bordered span of about 3em, `aria-hidden`, plus `<span className="sr-only">{t("games.choiceSort.gap")}</span>`. With a choice it renders `completeItem` with the label in `<strong>` and highlighted. WORD output must look exactly like spec 093's ("**el** mapa"). Use `break-words` throughout.
- [X] T018 `git mv` the game components and make them take `kind` (research R4, R7):
  - `ArticleDropBox` → `ChoiceDropBox.tsx` (label, colours and key hint from `SORT_KINDS[kind]` + i18n `games.{i18nKey}.boxLabel.{choice}` / `keyHint.{choice}`; droppable id = choice);
  - `FlyingWord` → `FlyingItem.tsx` (renders `ItemText`; sizing by format: WORD keeps today's classes, GAP_SENTENCE gets `w-full max-w-xl min-w-0 text-xl sm:text-2xl leading-snug text-balance`);
  - `GenderSortBoard` → `ChoiceSortBoard.tsx` (keyboard map from `SORT_KINDS[kind].keys`; `onDragEnd` accepts only the kind's choices; boxes from `kind.choices`; the middle area has an auto height with `min-h`);
  - `GenderSortStatus` → `ChoiceSortStatus.tsx`;
  - `MistakeReveal.tsx` (uses `ItemText` with the right choice, plus hint and note, `max-w-full`);
  - `GenderSortResult` → `ChoiceSortResult.tsx` (rows use `ItemText` completed and wrap; the "you chose X" line uses `choiceLabel`);
  - `GenderSortList` → `ChoiceSortList.tsx` ("N palabras/frases" from the kind's i18n);
  - `GenderSortStart` → `ChoiceSortStart.tsx`.
  - Shared strings move to `games.choiceSort.*`; game-specific ones go to `games.{i18nKey}.*`.
- [X] T019 Move the page bodies out of `front-end/src/routes/juegos_.el-o-la.tsx` and `juegos_.el-o-la_.$setId.tsx` into `components/games/ChoiceSortListPage.tsx` and `components/games/ChoiceSortGamePage.tsx` (prop `kind`). They take the game from `gameBySlug(SORT_KINDS[kind].routeSlug)`, and their Siguiente/back links use `/juegos/${routeSlug}`. The two el-o-la route files keep only `createFileRoute`, `head` (title, `noindex, nofollow`) and `<…Page kind="GENDER" />`. Do not edit `routeTree.gen.ts` by hand.
- [X] T020 [P] `git mv` the admin components:
  - `GenderSortAdmin` → `ChoiceSortAdmin.tsx`
  - `GenderSortForm` → `ChoiceSortForm.tsx`
  - `GenderSortWordRow` → `ChoiceSortItemRow.tsx`
  - `GenderSortPasteBox` → `ChoiceSortPasteBox.tsx`
  - Each takes `kind`; the renamed API calls and fields are used; the error codes become `CHOICE_SORT_SET_NOT_FOUND`/`CHOICE_SORT_SET_CHANGED`; the choice radio is built from `SORT_KINDS[kind].choices`; the Probar link goes to `/juegos/${routeSlug}/$setId`. In `GamesTab.tsx` render `<ChoiceSortAdmin kind="GENDER" />` in place of `<GenderSortAdmin />`.
  - Shared admin strings move to `admin.games.choiceSort.*`; the section title and paste help go to `admin.games.genderSort.*`.
- [X] T021 Update `front-end/src/i18n/locales/es.ts` and `ro.ts` for the moves in T017–T020:
  - `games.choiceSort.*` (shared: start, timer, counts, continue, network/changed/gone errors, result, `gap: "hueco"`);
  - `games.genderSort.*` (name, description, howTo, boxLabel.EL/LA, keyHint.EL/LA, dragHelp, itemCount, mistakeTitle);
  - `admin.games.choiceSort.*` and `admin.games.genderSort.*`.
  - `es.ts` types `t()`, so every key must exist there. Run `npm run lint && npm run build` and fix every reference.
- [X] T022 [P] In `front-end/src/lib/games.ts`, rename the GameInfo kind `"GENDER_SORT"` → `"GENDER"` (it now matches `SortKind`) and type `kind` as `"GUESS_WORD" | "LETTER_WHEEL" | SortKind`.

**Checkpoint**: the back end builds and `ChoiceSortRulesTest` is green; the front end lints and builds; `/juegos/el-o-la` plays against `/api/v1/games/choice-sort/gender/…`.

---

## Phase 3: User Story 1 - Play "¿Ser o estar?" (Priority: P1) 🎯 MVP

**Goal**: A signed-in player opens a ser/estar set at `/juegos/ser-o-estar/{id}` and plays a full round: gapped sentences, **ser**/**estar** boxes, keys ←/S and →/E, the mistake reveal with the infinitive, and a result list of completed sentences.

**Independent Test**: quickstart.md "US1: play" and "US1: long sentences on a phone". Uses the dev seed's ser/estar set.

### Tests for User Story 1

- [X] T023 [P] [US1] In `back-end/src/test/java/com/kuky/backend/games/GameTextTest.java`, add cases for `normalizeGapSentence(raw, 120)`:
  - `"Madrid  ____ en España. "` → `"Madrid ___ en España."`;
  - `"___ las tres."` and `"La fiesta ___"` are OK;
  - no gap / `"__"` only → error;
  - two gaps → error;
  - a stray `"_"` next to a gap → error;
  - a gap with no letter (`"___ ."`) → error;
  - a line break is collapsed;
  - exactly 120 characters is OK and 121 → error;
  - capitals and `¿¡,.` are kept.

### Implementation for User Story 1

- [X] T024 [US1] Add `SER_ESTAR("ser-estar", List.of("SER","ESTAR"), ItemFormat.GAP_SENTENCE)` to `games/model/SortKind.java`.
- [X] T025 [US1] Add `public static String normalizeGapSentence(String raw, int max)` to `games/service/GameText.java` (research R5, steps 1–7), with Spanish messages:
  - "La frase debe tener un hueco (___)."
  - "La frase solo puede tener un hueco (___)."
  - "Escribe el hueco con tres guiones bajos (___)."
  - "La frase debe tener al menos una letra."
  - "La frase puede tener como máximo 120 caracteres."
  - Then in `ChoiceSortRules.normalizeText`, map `GAP_SENTENCE` → `GameText.normalizeGapSentence(raw, SENTENCE_MAX)`. Make T023 green.
- [X] T026 [P] [US1] In `ChoiceSortRulesTest.java`, add SER_ESTAR cases:
  - normalize keeps capitals and punctuation;
  - the count message says "frases";
  - the row prefix is "Frase N: ";
  - duplicates are found ignoring case, accents and spaces, and the same sentence is allowed with different hints;
  - a choice `"EL"` on SER_ESTAR is refused, while `"ser"` (lower case) is accepted and stored `"SER"`;
  - `judge` right, wrong (returns the right choice and the note), an unknown item, and a wrong-kind choice.
- [X] T027 [US1] In `front-end/src/lib/choiceSort.ts`:
  - add the `SER_ESTAR` entry to `SORT_KINDS`: `apiSlug "ser-estar"`, `routeSlug "ser-o-estar"`, choices `SER`/`ESTAR`, labels `ser`/`estar`, keys `ArrowLeft`/`s` and `ArrowRight`/`e`, format `GAP_SENTENCE`, `pastePrefixes` `ser`/`estar`, `i18nKey "serEstar"`, distinct box colours (e.g. amber/teal), never colour alone;
  - add `normalizeGapSentence`, mirroring GameText (keep identical);
  - make `completeItem` for GAP_SENTENCE replace `___` with the label;
  - make `validateRows` for GAP_SENTENCE add the problems `gapMissing`, `gapMany`, `gapStray`, `gapNoLetters` and `textLength` (> 120).
- [X] T028 [US1] Create `front-end/src/routes/juegos_.ser-o-estar.tsx` and `juegos_.ser-o-estar_.$setId.tsx`: thin routes like the el-o-la ones (T019), with titles "¿Ser o estar? — Destino: Español", `path` `/juegos/ser-o-estar`, `noindex, nofollow`, and `<ChoiceSortListPage kind="SER_ESTAR" />` / `<ChoiceSortGamePage kind="SER_ESTAR" />`.
- [X] T029 [P] [US1] Add `games.serEstar.*` in `front-end/src/i18n/locales/es.ts` and `ro.ts`: name "¿Ser o estar?", description, howTo, `boxLabel.SER/ESTAR`, `keyHint.SER` "← S", `keyHint.ESTAR` "→ E", dragHelp, itemCount ("{{count}} frases"), mistakeTitle, emptyList. In Romanian the game name stays "¿Ser o estar?".
- [X] T030 [US1] Check the sentence layout in `ChoiceSortBoard.tsx` / `FlyingItem.tsx` / `ChoiceDropBox.tsx` (research R7): for GAP_SENTENCE the boxes use `min-h-[5.5rem] sm:min-h-[9rem]` and the label text is smaller (`text-3xl sm:text-4xl`). A 120-character sentence plus the boxes, timer and counts must fit a 375×812 viewport without scrolling. Check in the browser with `resize_window` mobile.
- [X] T031 [P] [US1] Add a second block to `back-end/src/main/resources/db/dev/games_seed.sql` (research R10). Insert into `choice_sort_sets (kind, topic, items, display_order)` with `'SER_ESTAR', 'Ser y estar básicos', …, 0`, only `WHERE NOT EXISTS (SELECT 1 FROM choice_sort_sets WHERE kind = 'SER_ESTAR')`. Use 14 items with fixed literal UUIDs and `{id,text,choice,hint,note}`:
  - Madrid ___ en España. (ESTAR, "estar: ubicación")
  - Yo ___ de Rumanía. (SER, "ser: origen")
  - La sopa ___ fría. (ESTAR, hint "temperatura")
  - Mi hermana ___ médica. (SER, "ser: profesión")
  - Hoy ___ lunes. (SER)
  - Juan ___ aburrido. (SER, hint "carácter", "ser aburrido: no es divertido")
  - Juan ___ aburrido. (ESTAR, hint "ahora", "estar aburrido: se aburre")
  - La puerta ___ abierta. (ESTAR, "estar: resultado")
  - La fiesta ___ en mi casa. (SER, "ser: dónde ocurre un evento")
  - Nosotros ___ cansados. (ESTAR)
  - ___ las tres de la tarde. (SER, "ser: la hora")
  - El café ___ muy caliente. (ESTAR)
  - Esta mesa ___ de madera. (SER, "ser: material")
  - ¿Dónde ___ los niños? (ESTAR)
  - Every item must pass the data-model rules.
- [X] T032 [US1] Move the existing "Primeras palabras" block in the same file to the new shape: `INSERT INTO choice_sort_sets (kind, topic, items, display_order) SELECT 'GENDER', …` with `"text"`/`"choice"` keys, guarded by `NOT EXISTS (… WHERE kind = 'GENDER')`. Update the header comment (specs 091–094).

**Checkpoint**: quickstart US1 passes in the browser.

---

## Phase 4: User Story 2 - "¿El o la?" keeps working (Priority: P1)

**Goal**: Every spec-093 behaviour of "¿El o la?" is unchanged after the rename.

**Independent Test**: quickstart.md "US2", plus the spec-093 quickstart US1–US3.

- [X] T033 [US2] In `ChoiceSortIntegrationTest.java`, keep every spec-093 assertion on the `gender` paths (access 401/403, CRUD, validation messages, move/compaction, version 409, unknown item 422, no `choice`/`note` in list/start). Add one assertion that the start response carries `"kind":"GENDER"`.
- [X] T034 [US2] Browser regression on `/juegos/el-o-la`:
  - el/la boxes with the sky/pink colours;
  - ←/E and →/L work, and S does nothing;
  - the mistake reveal shows "**el** mapa" plus the note;
  - the result list, Repasar fallos and Siguiente work;
  - the hint is shown;
  - on a 375 px phone the word card looks exactly as in spec 093 (same font size).
  - Fix any visual difference in `ItemText`/`FlyingItem`.
- [X] T035 [US2] Apply a local V70 to a database holding spec 093's V69 and the old seed (quickstart Setup steps 1–2). Confirm the gender set has `kind = 'GENDER'`, `text`/`choice` keys, unchanged order and ids, and plays.

**Checkpoint**: "¿El o la?" is indistinguishable from spec 093 for players and the teacher.

---

## Phase 5: User Story 3 - Catalog and kind isolation (Priority: P2)

**Goal**: "¿Ser o estar?" is its own card in `/juegos`. Each game lists and opens only its own kind's sets; signed-out visitors get the invitation; the pages are noindex.

**Independent Test**: quickstart.md "US3".

- [X] T036 [P] [US3] Create `front-end/src/assets/games/ser-estar.svg`: a new icon in the style of `gender-sort.svg` (same viewBox, stroke and palette), showing two boxes or "ser | estar".
- [X] T037 [US3] Add the catalog entry `{ slug: "ser-o-estar", kind: "SER_ESTAR", icon: serEstarIcon, nameKey: "games.serEstar.name", descriptionKey…, howToKey… }` to `front-end/src/lib/games.ts`, after "el-o-la". Widen the `slug` union and the `GameKey` type. Update the header comment ("specs 091–094").
- [X] T038 [US3] In `ChoiceSortGamePage.tsx`, show a 404 on start, or a start response whose `kind` differs from the page's, as "Esta lista ya no existe" with the link back to `/juegos/${routeSlug}`. `ChoiceSortListPage.tsx` shows the kind's `emptyList` text when there are no sets.
- [X] T039 [US3] In `ChoiceSortIntegrationTest.java`, add:
  - an unknown kind slug (`/api/v1/games/choice-sort/por-para/sets`) → 404 `CHOICE_SORT_SET_NOT_FOUND`;
  - a gender set's id under `/ser-estar/` for start, sort and reveal → 404, and the other way round;
  - `GET /ser-estar/sets` lists only ser/estar sets, numbered from 1, with `total` = that kind's count;
  - list/start responses of a ser/estar set contain no `choice` or `note`;
  - sort with `"choice":"EL"` on a ser/estar set → 422;
  - signed out → 401.
- [X] T040 [US3] Browser checks (quickstart US3): four games in `/juegos`; a cross-kind URL shows "Esta lista ya no existe"; signed-out pages show the invitation and send no sentence over the network; the `<meta name="robots" content="noindex, nofollow">` tag is present. `front-end/src/routes/robots[.]txt.ts` already disallows `/juegos`: confirm it, with no change.

**Checkpoint**: Both games are reachable from the catalog and fully separated.

---

## Phase 6: User Story 4 - Teacher manages ser/estar sets (Priority: P2)

**Goal**: In the panel's Juegos tab, a "¿Ser o estar?" section next to "¿El o la?", with create/edit/paste/validate/move/delete/Probar and its own order.

**Independent Test**: quickstart.md "US4".

- [X] T041 [US4] In `front-end/src/lib/choiceSort.ts`, `parsePasted("SER_ESTAR", text)` (research R9):
  - regex `^\s*(ser|estar)\s*:\s*(.+?)\s*$` (case-insensitive);
  - a trailing `(…)` with text before it becomes the hint;
  - the sentence goes through `normalizeGapSentence` and is kept as typed after normalization (not lower-cased);
  - a missing prefix → `reason: "prefix"`, a failed gap check → `reason: "gap"`;
  - gender lines (`el mapa`) are unrecognized here, and `ser:` lines are unrecognized in GENDER.
- [X] T042 [US4] In `ChoiceSortItemRow.tsx`:
  - GAP_SENTENCE rows use a full-width `Input` (maxLength 140 so over-long text can be shown and flagged; the limit message says 120) with the placeholder "Madrid ___ en España.";
  - the choice is a ser/estar radio;
  - row problems are shown with the new messages (`gapMissing` "Falta el hueco (___)", `gapMany`, `gapStray`, `gapNoLetters`, `textLength`);
  - on phones the row stacks: sentence on top, then choice/hint/note.
- [X] T043 [US4] In `ChoiceSortPasteBox.tsx`, show the kind's paste help (`admin.games.{i18nKey}.pasteHelp`, which for ser/estar includes the example lines and the note about trailing parentheses), and list unrecognized lines with their line number and reason (`admin.games.choiceSort.pasteReason.prefix/gap`).
- [X] T044 [US4] In `ChoiceSortForm.tsx` / `ChoiceSortAdmin.tsx`, use the kind's texts: section title "¿Ser o estar?", "Nueva lista", count "N frases (10–60)", the delete confirmation, and the Probar link to `/juegos/ser-o-estar/$setId`. In `front-end/src/components/admin/games/GamesTab.tsx`, add `<ChoiceSortAdmin kind="SER_ESTAR" />` after the GENDER section.
- [X] T045 [P] [US4] Add `admin.games.serEstar.*` (title, emptyList, pasteHelp, placeholder, itemNoun) and the new shared `admin.games.choiceSort.rowProblems.gap*` / `pasteReason.*` to `front-end/src/i18n/locales/es.ts` and `ro.ts`.
- [X] T046 [US4] In `ChoiceSortIntegrationTest.java`, add teacher tests on `/admin/games/choice-sort/ser-estar/sets`:
  - create with `"Madrid  ____ en España. "` → normalized text and assigned ids, `kind` SER_ESTAR, appended at position 1 of its kind while the gender positions are unchanged;
  - validation 422s naming the row: no gap, two gaps, 121 characters, a missing choice, choice `"EL"`, duplicates, 9 items;
  - PUT keeps item ids;
  - a body with `"kind":"GENDER"` on create/update is ignored (the set stays SER_ESTAR);
  - PUT/DELETE/position of a ser/estar id under `/gender/` → 404;
  - move and delete within ser/estar leave the gender `display_order` values untouched (assert in SQL);
  - non-admin → 403.
- [X] T047 [US4] Browser checks (quickstart US4, steps 1–7): the paste example lines give the expected rows and the expected unrecognized lines with reasons; the validation blocks saving; a saved set appears only in `/juegos/ser-o-estar`; move and delete affect only the ser/estar list; Probar opens the ser/estar game.

**Checkpoint**: The teacher can create and manage ser/estar sets independently of the gender sets.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T048 [P] Update `CLAUDE.md` (research R11):
  - in the **Games** bullet, replace the "¿El o la?" (spec 093) part with the choice-sort kinds model: `choice_sort_sets` with `kind`; per-kind order and lock; `ChoiceSortRules`/`SortKind`/`ItemFormat`; paths `/api/v1/games/choice-sort/{gender|ser-estar}/…` and admin paths; `choice` strings, with a wrong-kind choice → 422; the gap-sentence rule mirrored in `lib/choiceSort.ts`; the dev seed with both sets;
  - in the error codes, `GENDER_SORT_SET_*` → `CHOICE_SORT_SET_NOT_FOUND` 404 / `CHOICE_SORT_SET_CHANGED` 409 (spec 094);
  - in the pages table, add `/juegos/ser-o-estar` and `/juegos/ser-o-estar/{id}`, and extend the `/panel` Juegos description with the "¿Ser o estar?" sets and their `ser: …`/`estar: …` paste lines.
- [X] T049 [P] Add the line "Superseded by `specs/094-ser-estar-game/contracts/api.md` (choice-sort kinds) before release." at the top of `specs/093-gender-sort-game/contracts/api.md`.
- [X] T050 Search the repository for leftovers: `rg -i "gender_sort|gendersort|gender-sort|GENDER_SORT|articleLabel|ArticleDropBox|FlyingWord" back-end/src front-end/src`. The only allowed hits are in V69 and the spec-093 history comments. Fix the rest.
- [ ] T051 Run the full checks: `cd back-end && ./gradlew build` (the unit tests pass; integration is skipped locally) and `cd front-end && npm run lint && npm run format && npm run build`. Then run the whole quickstart.md in the browser, including reduced motion and the screen-reader announcement of the gap ("hueco").
  - Done: back-end build and unit tests, front-end build, lint on changed files (prettier on changed files only). Not done: reduced motion and screen-reader checks in the browser; integration tests run in CI only.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none. T003 depends on T002.
- **Foundational (Phase 2)**: depends on Setup; blocks every story. Back end runs T004–T006 [P], then T007 → T008 → T009 → T010 [P] → T011 → T012 → T013 → T014. Front end runs T015 → T016 → T017 [P] → T018 → T019, with T020 [P] after T015; T021 last; T022 [P].
- **US1 (Phase 3)**: after Foundational.
- **US2 (Phase 4)**: after Foundational; can run alongside US1. T035 needs T001 and T032.
- **US3 (Phase 5)**: after Foundational. T038–T040 need US1's SER_ESTAR kind (T024, T027, T028).
- **US4 (Phase 6)**: after US1's T024/T025/T027 (kind and gap rules). Independent of US3.
- **Polish (Phase 7)**: after all stories.

### Within each story

The tests are written next to the implementation (T023 before T025; T026 with T025). Rules come before the API, the API before the UI, and the UI before the browser checks.

### Parallel Opportunities

- Setup: T001 ∥ T002.
- Foundational: T004 ∥ T005 ∥ T006; T010 ∥ (T015 → T016); T017 ∥ T020 ∥ T022.
- US1: T023 ∥ T029 ∥ T031; T026 after T025.
- US3: T036 ∥ T037-prep.
- US4: T045 ∥ T041.
- Polish: T048 ∥ T049.

## Parallel Example: User Story 1

```text
Task: "T023 [P] [US1] Add normalizeGapSentence cases to GameTextTest.java"
Task: "T029 [P] [US1] Add games.serEstar.* strings to es.ts and ro.ts"
Task: "T031 [P] [US1] Add the ser/estar sample block to games_seed.sql"
```

## Implementation Strategy

### MVP first

1. Phase 1 + Phase 2: the rename, with "¿El o la?" still working at its new paths.
2. Phase 3 (US1): "¿Ser o estar?" playable by URL with the dev seed. **Stop and validate** with quickstart US1.
3. Phase 4 (US2): the regression pass. Together with US1, this is the shippable core.

### Incremental delivery

4. US3: the catalog card and isolation, which makes the game discoverable.
5. US4: teacher management, which makes it real teaching material.
6. Polish: docs, leftover sweep, full verification.

### Notes

- The rename is mechanical but wide. Keep the app building after Phase 2 before touching any ser/estar behaviour.
- Commit after each phase or logical group.
- Do not edit `routeTree.gen.ts` by hand; the dev server regenerates it when route files change.
