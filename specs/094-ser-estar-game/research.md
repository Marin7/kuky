# Research: "¿Ser o estar?" (choice-sort kinds)

These decisions extend spec 093's research (`specs/093-gender-sort-game/research.md`, R1–R11). Anything not restated here is unchanged: per-item judging plus a final reveal, the shuffle in the browser, the deadline-based countdown, `@dnd-kit` drag/tap/keys, Repasar fallos only in the browser, and the version taken from `updated_at`.

## R1 — Migration: a new V70; V69 is not edited

- **Decision**: Add `V70__choice_sort_kinds.sql`. It:
  - renames the table `gender_sort_sets` → `choice_sort_sets` and the column `words` → `items`;
  - renames the constraints and the index;
  - adds `kind TEXT NOT NULL` (added with `DEFAULT 'GENDER'` so existing rows become gender sets, then the default is dropped) with `CHECK (kind IN ('GENDER','SER_ESTAR'))`;
  - rewrites every stored item `{id, word, article, hint, note}` → `{id, text, choice, hint, note}` with `jsonb_agg(... ORDER BY ordinality)`, which keeps the order;
  - replaces `gender_sort_sets_display_order_idx` with `choice_sort_sets_kind_order_idx (kind, display_order)`.
- **Rationale**:
  - V69 is in commit `23cee5f`, already pushed to `origin/release/v2`. Any database that ran it (a teammate's, a staging server) would fail Flyway validation if V69 changed.
  - A rename keeps the "reuse the existing table" intent and leaves no misleading `gender_*` name behind.
  - Before release, the data is at most the dev sample, but the rewrite handles real rows too.
  - `display_order` values are already contiguous 0..n-1 and every existing row becomes `GENDER`, so each kind starts contiguous.
- **Alternatives considered**:
  - Editing V69 in place: rejected, because the checksum would break databases that already applied it.
  - Keeping the table and JSON names: rejected, because "gender" would mislabel every future kind.
  - A separate table per kind: rejected, as it is against the request and SC-008.

## R2 — Order and lock per kind

- **Decision**:
  - `display_order` is contiguous 0..n-1 **within a kind**.
  - Every order query filters `kind = :kind`: list, count, `shiftRange`, `compactAfter`, append on create.
  - The advisory lock key is `hashtextextended('choice-sort-order:' || kind, 0)`.
  - Players see "Lista N" numbered within their game, and `total` counts only that kind.
- **Rationale**: Each game shows only its own sets (FR-013), and the teacher orders each kind separately (FR-014). A move in one kind must never shift the other (US4-7). A per-kind lock serializes exactly the rows a move touches.
- **Alternatives considered**: A single global order filtered per kind would give gaps in the numbering and cross-kind moves, so it was rejected.

## R3 — The kind is a path segment

- **Decision**:
  - Player paths: `/api/v1/games/choice-sort/{kind}/sets[/{id}[/sort|/reveal]]`. Teacher paths: `/api/v1/admin/games/choice-sort/{kind}/sets[/{id}[/position]]`.
  - `{kind}` is the kind's slug: `gender` or `ser-estar` (`SortKind.fromSlug`).
  - An unknown slug, or a set whose stored kind differs from the path, → `404 CHOICE_SORT_SET_NOT_FOUND` (the repository's `findById(kind, id)` filters by both).
  - Create (`POST …/{kind}/sets`) fixes the kind. Save requests have **no** `kind` field (an unknown property is ignored, as for other DTOs), so a set's kind can never change.
  - The start response echoes `kind`, for the front end's own sanity checks.
- **Rationale**:
  - The address scheme of the other games (`/games/<slug>/…`) is kept.
  - Kind isolation (FR-013, US3-5) and kind immutability (FR-001, US4-9) come out of the routing itself, with no extra checks to forget.
  - `SecurityConfig` is untouched, since both prefixes are already matched.
- **Alternatives considered**:
  - `?kind=` query parameter: an easier-to-miss filter that is optional by default, so rejected.
  - `kind` in the body on create plus a refusal on update: more code for the same guarantee, so rejected.
  - Separate `/games/ser-estar/…` controllers: duplicated code, so rejected.

## R4 — Rename map (spec 093 is unreleased, FR-005)

| Spec 093 | Now |
|---|---|
| table `gender_sort_sets`, column `words` | `choice_sort_sets`, `items` |
| item JSON `word`, `article` | `text`, `choice` |
| `GenderSortSet`, `GenderSortWord`, `GenderSortRules`, `GenderSort*Service/Repository/Controller` | `ChoiceSortSet`, `ChoiceSortItem`, `ChoiceSortRules`, `ChoiceSort*` |
| enum `Article {EL, LA}` | removed; `String choice` checked against `SortKind.choices()` |
| `GameKind.GENDER_SORT("gender-sort")` | `GameKind.CHOICE_SORT("choice-sort")` |
| DTO fields `wordId`, `article`, `words`, `wordCount` | `itemId`, `choice`, `items`, `itemCount` |
| `GenderSortWordCardDto {id, word, hint}` | `ChoiceSortCardDto {id, text, hint}` |
| `GENDER_SORT_SET_NOT_FOUND` / `GENDER_SORT_SET_CHANGED` | `CHOICE_SORT_SET_NOT_FOUND` / `CHOICE_SORT_SET_CHANGED` |
| `lib/genderSort.ts`, `useGenderSortRound`, `GenderSort*` components, `ArticleDropBox`, `FlyingWord`, `GenderSortWordRow` | `lib/choiceSort.ts`, `useChoiceSortRound`, `ChoiceSort*`, `ChoiceDropBox`, `FlyingItem`, `ChoiceSortItemRow` |
| `games.genderSort.*` i18n (shared + game texts) | shared → `games.choiceSort.*`; game name/description/howTo/box texts stay `games.genderSort.*`, plus `games.serEstar.*` |

- **Rationale**: Each name says what it is for all kinds. `git mv` keeps the history. Doing it now costs nothing, since there are no clients outside this repository.
- **Note**: The choice changes from an enum to a string so that a new kind adds no new Java enum of answers. A choice outside the kind's pair is a domain error, handled by `ChoiceSortRules.judge`: **422 `VALIDATION_ERROR`**, where spec 093 gave 400 for a bad enum value. The contract records this.

## R5 — Gap-sentence rules (`ItemFormat.GAP_SENTENCE`)

- **Decision**: `GameText.normalizeGapSentence(raw, max)` is pure and mirrored in `lib/choiceSort.ts`. In order:
  1. Null → empty. Control characters (line breaks included) → spaces. Collapse whitespace and trim.
  2. Every run of **3 or more** `_` → `___` (with whitespace around it kept as is).
  3. Count the gaps: exactly **1**, else "La frase debe tener un hueco (___)." / "…solo un hueco (___)."
  4. No other `_` left (a run of 1–2 underscores): "Escribe el hueco con tres guiones bajos (___)."
  5. At least one letter outside the gap (`Character.isLetter`).
  6. Length ≤ **120** after normalization (the gap counts as 3).
  7. Capitalization and punctuation kept as typed.
- **Duplicate key**: unchanged from spec 093, `fold(collapse(text).toUpperCase(ROOT)) + "|" + fold(…hint…)`. It works on sentences as is: case, accents (explicit fold, Ñ ≠ N) and extra spaces are ignored, punctuation counts. The same sentence may appear twice only with different hints (the spec's es/está "aburrido" case).
- **WORD format**: exactly spec 093's rule (`normalizeWordText(raw, 1, 30, 1)`, lower case).
- **Shared limits**: 10–60 items, hint ≤ 40, note ≤ 150 and topic ≤ 60 are the same for all kinds; only the text rule and maximum come from the format.
- **Alternatives considered**: Storing the gap position separately was rejected: the `___` marker is what the teacher types and pastes, and one string is simpler. Allowing `…` or `[ ]` as gaps was rejected because one notation avoids ambiguity.

## R6 — Extension recipe (SC-008)

Adding, for example, por/para later is:
1. `SortKind.POR_PARA("por-para", List.of("POR","PARA"), ItemFormat.GAP_SENTENCE)`;
2. a migration widening `choice_sort_sets_kind_check`;
3. one `SORT_KINDS` entry (labels, keys, colours, paste prefixes `por:`/`para:`, format);
4. i18n strings;
5. two thin route files and a `GAMES` catalog entry with an icon;
6. one `<ChoiceSortAdmin kind="POR_PARA"/>` line.

This needs no new endpoint, table, service, component or test class, only new cases in the existing tests. Pretérito/imperfecto is the same, with labels "pretérito"/"imperfecto". The only kind-specific code paths are `ItemFormat` (two formats) and the kind config.

- **Alternatives considered**: Kinds as data rows (a `sort_kinds` table) were rejected. Labels and keys are i18n/UI concerns, and "rules are code" is the project's games convention (spec 091).

## R7 — Card sizing and wrapping (FR-010, SC-004)

- **Decision**: The item format, not the kind, decides how big the text is drawn.
  - `WORD` keeps spec 093's `text-3xl sm:text-4xl` card.
  - `GAP_SENTENCE` uses a full-width card (`w-full max-w-xl`, `min-w-0`) with `text-xl sm:text-2xl`, `leading-snug`, `break-words` and `text-balance`.
  - The board's middle area uses `min-h` with auto height instead of a fixed height, so 4–5 wrapped lines push the boxes down rather than overlapping them.
  - On phones the boxes shrink to `min-h-[5.5rem]` for `GAP_SENTENCE`.
  - `MistakeReveal` and the result list use the same `ItemText`, wrapping inside `max-w-full`.
- **Check**: 120 characters at 20 px on a 335 px content width is about 30–32 characters per line, so 4 lines ≈ 110 px. Status (~40) + card (~150) + boxes (88) + gaps fits well within a 667 px tall phone viewport below the site header. This is verified in the browser in quickstart.
- **Gap rendering**: `ItemText` splits on `___`. The blank is an inline-block, bottom-bordered span about 3em wide, `aria-hidden`, with a visually-hidden "hueco" (i18n `games.choiceSort.gap`) for screen readers. Completed, the gap holds the kind's label (`estar`) in bold, highlighted (Clarification 1: the infinitive). `WORD` completes as `label + " " + text`, exactly as in spec 093.

## R8 — Pages, routes and panel

- **Decision**:
  - The body of `routes/juegos_.el-o-la.tsx` / `…_.$setId.tsx` moves into `components/games/ChoiceSortListPage.tsx` / `ChoiceSortGamePage.tsx`, which take `kind`.
  - The four route files only declare the path, the `head` (title, `noindex, nofollow`) and render the page component with their kind. TanStack file routes cannot be parameterized by kind, so four small files it is.
  - Each kind's catalog slug comes from `SORT_KINDS[kind].routeSlug` (`el-o-la`, `ser-o-estar`), which **Siguiente**, Probar links and back links use.
  - `GamesTab` renders `ChoiceSortAdmin` twice, with its own heading and paste help from the kind's i18n.
- **Rationale**: One code path keeps "¿El o la?" from drifting (SC-006), and the routes stay what the router needs.

## R9 — Paste syntax for ser/estar

- **Decision**: `parsePasted(kind, text)` works per non-empty line.
  - `GENDER`: unchanged, `^\s*(el|la)\s+(.+)$`.
  - `SER_ESTAR`: `^\s*(ser|estar)\s*:\s*(.+?)\s*$`, case-insensitive; the colon is required (it avoids reading "Ser feliz ___ …" as a prefix).
  - Both: a trailing `(…)` with text before it becomes the hint, as in spec 093.
  - The sentence then goes through the same gap check as the row editor. Lines with no prefix, or that fail the gap check, are listed as unrecognized with their line number and **reason** (`prefix` / `gap`), and are not added.
  - The prefixes come from `SORT_KINDS[kind].pastePrefixes`, so `el mapa` pasted into a ser/estar set is unrecognized, and the other way round.
- **Known limit**: A sentence that really ends in parentheses, such as "(…)", is read as a hint. The teacher fixes it in the row. This is documented in the paste help.

## R10 — Dev seed

- **Decision**: `db/dev/games_seed.sql` (run by hand after migrations) gets:
  - the "Primeras palabras" gender block, now inserting into `choice_sort_sets (kind, topic, items, display_order)` with `{text, choice}` keys, guarded by `NOT EXISTS (… WHERE kind = 'GENDER')`;
  - a new ser/estar block, "Ser y estar básicos": 14 sentences with fixed ids, guarded by `NOT EXISTS (… WHERE kind = 'SER_ESTAR')`. It includes at least one hint (e.g. "Juan ___ aburrido." with hints "carácter" / "ahora") and several notes ("estar: ubicación", "ser: origen", "estar: estado").
- Databases that already ran the old seed keep their gender set, rewritten by V70; re-running the seed then adds only the ser/estar set. Production never runs it (FR-021).

## R11 — Documentation

- **Decision**: In `CLAUDE.md`, the spec-093 "¿El o la?" part of the **Games** bullet, the error-code list (`GENDER_SORT_SET_*` → `CHOICE_SORT_SET_*`), the routes table (adding `/juegos/ser-o-estar[/{id}]`) and the `/panel` row become the kinds model. `specs/093-gender-sort-game/contracts/api.md` gets a one-line pointer to this spec's contract, which supersedes it.
