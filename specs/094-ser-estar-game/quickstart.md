# Quickstart: validating "¿Ser o estar?" and the choice-sort kinds

The data shapes are in [data-model.md](data-model.md) and the endpoints in [contracts/api.md](contracts/api.md).

## Prerequisites

- The local setup from `CLAUDE.md`: PostgreSQL 18 `kuky_dev` and Mailpit.
- An ADMIN account (the `app.scheduling.teacher-email` account) and one ordinary account (role USER is enough).
- Ideally the local database **already has spec 093's V69 and the old dev seed applied**, so that V70's rewrite of an existing gender set gets exercised.

## Setup

1. Back end, which applies V70 on start:
   ```bash
   cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'
   ```
   Expected: Flyway reports `V70__choice_sort_kinds` applied, with no validation error on V69.
2. Check the migration in psql:
   ```sql
   SELECT kind, topic, display_order, items->0 FROM choice_sort_sets ORDER BY kind, display_order;
   ```
   Expected: the old "Primeras palabras" set has `kind = 'GENDER'`, and its items use the keys `text`/`choice`, with no `word`/`article`. The table `gender_sort_sets` no longer exists.
3. Seed, run by hand:
   ```bash
   psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/games_seed.sql
   ```
   Expected: only the ser/estar sample "Ser y estar básicos" is added; the gender set is not duplicated. Running the seed again adds nothing.
4. Front end: `cd front-end && npm run dev` → http://localhost:8080

## Automated checks

```bash
cd back-end && ./gradlew test --tests '*ChoiceSortRulesTest' --tests '*GameTextTest' --tests '*GuessWordRulesTest' --tests '*LetterWheelRulesTest'
cd front-end && npm run lint && npm run build
```

`ChoiceSortIntegrationTest` runs in CI against Postgres. It covers access, CRUD per kind, kind isolation, per-kind order, the version check, a wrong-kind choice → 422, and the absence of choices and notes in list/start responses.

## Browser checks

### US1: play "¿Ser o estar?" (signed in as the ordinary account)

1. Open `/juegos` → the "¿Ser o estar?" card → `/juegos/ser-o-estar`. Expected: "Lista 1 · Ser y estar básicos · 14 frases". No sentence is shown.
2. Open it, keep 1 minute, press **Empezar**. Expected: the **ser** (left) and **estar** (right) boxes with the key hints "← S" / "→ E", the timer, the counts, the items left, and a sentence whose gap shows as a blank.
3. Sort one sentence right by dragging, one with a box click, one with **S**, one with **→**. Expected: a ✓ flash, and the next sentence flies in.
4. Sort one wrong. Expected: ✗; the reveal shows the sentence with **estar**/**ser** in the gap, highlighted, plus the note; it continues after about 2 s, or at once on Enter.
5. Press **E**, **L** and **←**/**→**: in this game only ←/S/→/E sort. **L** does nothing.
6. Let time run out. Expected: the result shows the counts, the time and every sentence completed with its verb, mistakes first, with notes; **Repasar fallos** replays only the missed ones; **Siguiente** returns to the list (there is only one ser/estar set).
7. DevTools → Network: the list/start responses contain no `choice` or `note`. A sort response carries only that item's choice.
8. Screen reader or accessibility tree: the gap is read as "hueco", and the result of each sort is announced.
9. With reduced motion emulated: there is no fly-in animation.

### US1: long sentences on a phone (SC-004)

1. As the teacher, add to a ser/estar set a 120-character sentence, e.g. "Aunque todos dicen que el examen de mañana ___ muy difícil, yo creo que si estudiamos juntos esta tarde lo aprobaremos." (adjust to exactly 120), with a 150-character note.
2. `resize_window` mobile (375×812), play until that sentence. Expected: it wraps onto several lines inside the card, and the card, both boxes, the timer and the counts are visible without scrolling. The mistake reveal and the result row also wrap without clipping.

### US2: "¿El o la?" regression

1. `/juegos/el-o-la` → "Primeras palabras". Play: the boxes **el**/**la**, keys ←/E and →/L; a wrong sort shows "**el** mapa" plus the note; the result list, Repasar fallos and Siguiente all work.
2. Run through the spec-093 quickstart for US1–US3. Everything passes unchanged.

### US3: catalog and isolation

1. `/juegos` lists four games, each with an icon, name, description and how-to.
2. Take the gender set's id and open `/juegos/ser-o-estar/<that id>`. Expected: "Esta lista ya no existe" with a link back to the list. Do the same the other way round.
3. Sign out and open `/juegos/ser-o-estar` and a set URL. Expected: the sign-in invitation, and no sentence in the page or in network traffic.
4. View the page source / `head`: `<meta name="robots" content="noindex, nofollow">`. `/robots.txt` contains `Disallow: /juegos`.

### US4: teacher (`/panel` → Juegos)

1. The "¿Ser o estar?" section appears next to "¿El o la?", each with its own list.
2. **Nueva lista** in the ser/estar section. Paste: (write both verbs in brackets where the gap goes, ser first, e.g. `ser: Madrid [es|está] grande.`; a `___` line leaves them to fill in)
   ```text
   ser: Madrid ___ grande.
   ESTAR:La sopa ___ fría. (temperatura)
     estar :  Yo ___ cansado.
   el mapa
   ser: Mi hermano __ alto.
   estar: Tú ___ en casa y ___ feliz.
   ```
   Expected: the first 3 lines become rows ("La sopa ___ fría." with hint "temperatura"). Lines 4–6 are listed as not added: line 4 has no prefix, line 5 has no gap (two underscores), line 6 has two gaps.
3. Add rows up to 10 and save. Then try:
   - an 11th row with "Madrid ___ GRANDE." (a duplicate, case ignored): blocked, naming both rows;
   - a 121-character sentence: blocked;
   - a row with no choice: blocked;
   - 9 rows: blocked, with the count shown.
4. Saved: the set appears last in the ser/estar list at `/juegos/ser-o-estar`, and is **not** listed in `/juegos/el-o-la`. **Probar** opens it in the ser/estar game.
5. Move it to position 1. Expected: the ser/estar order changes, the gender order doesn't.
6. Delete it after confirming. Expected: it is gone and the positions are compacted.
7. API check (DevTools console, as the teacher):
   - a `PUT /api/v1/admin/games/choice-sort/gender/sets/<ser-estar id>` → 404;
   - a `POST …/games/choice-sort/ser-estar/sets/<id>/sort` with `"choice":"EL"` → 422;
   - as a non-teacher, any admin call → 403.
