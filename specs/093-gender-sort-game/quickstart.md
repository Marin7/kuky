# Quickstart: Gender-sort game ("¿El o la?")

These checks prove the feature works end to end. The details are in [contracts/api.md](contracts/api.md) and [data-model.md](data-model.md).

## Prerequisites

- The local setup from `CLAUDE.md`: PostgreSQL `kuky_dev` and Mailpit.
- Back end on the `local` profile, which applies `V69__gender_sort_sets.sql`:
  ```bash
  cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'
  ```
- Seed the **dev-only** sample data. The script now also inserts the set "Primeras palabras", but only when `gender_sort_sets` is empty:
  ```bash
  psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/games_seed.sql
  ```
- Front end: `cd front-end && npm run dev` (http://localhost:8080).
- Two accounts: the teacher (ADMIN) and an ordinary `USER`.

## Automated checks

```bash
cd back-end && ./gradlew test --tests '*GenderSortRulesTest*' --tests '*GameTextTest*'   # pure, run locally
cd back-end && ./gradlew build                     # GenderSortIntegrationTest runs in CI
cd front-end && npm run lint && npm run build
```

`GenderSortRulesTest` must cover:
- "  Águila " → "águila"; "el mapa" as a word is allowed (multi-word); digits, a leading hyphen or 31 characters → refused
- hint over 40 or note over 150 → refused; empty hint and note are allowed
- 9 or 61 words → refused; 10 and 60 → accepted
- "cometa"/"juguete" + "Cometa"/"astronomía" → accepted; "cometa"/"" + "COMETA"/"" → refused as duplicates; "año" and "ano" are not duplicates
- ids: a valid unique id is kept; a duplicate or malformed id gets a new one
- judging: right/wrong for both articles; the note is returned either way

`GenderSortIntegrationTest` must cover:
- signed out → 401; USER can list/start/sort/reveal; USER on admin endpoints → 403
- list and start responses contain no `article` and no `note` field
- create, edit, move-to-position, delete and compaction
- a stale `version` on sort/reveal → 409 `GENDER_SORT_SET_CHANGED`; a deleted set → 404; a foreign `wordId` → 422; `"article":"LOS"` → 400

## Browser checks

**US1 — play** (signed in as the USER):
1. Open `/juegos/el-o-la/{sample id}`. The start screen offers 1/2/3 minutes with 1 preselected. Press **Empezar**.
2. A word flies in between the **el** and **la** boxes. The timer, right/wrong counts and words left are visible. Check the network tab: no response so far contains an article.
3. Sort a word right by **dragging** it, one by **tapping** a box, one with **←/E** and one with **→/L**. Each counts once, and the next word appears at once.
4. Sort "agua" into **la**. It shows "**el** agua" and the note for about 2 s; **Continuar**/Enter skips the wait.
5. "cometa" shows its hint under the word.
6. Drop a word outside both boxes: it snaps back and nothing is counted. Double-tap a box quickly: it counts once.
7. Let the minute run out. Sorting stops, the remaining words count as not sorted, and the result lists every word with its article, mistakes first, with the notes.
8. **Repasar fallos**: the start screen shows the last duration, and the round has only the missed words. If everything was right, the button is not shown.
9. **Jugar otra vez**: all words come back, in a different order.
10. **Siguiente**: the next set opens, or the list after the last set.

**Timer**: the last 10 s change look. A screen reader announces 30 s and 10 s left. In a background tab the time keeps running.

**Phone (375 px, touch)**: the word, both boxes, the timer and the counts fit without scrolling, and drag and tap both work.

**Reduced motion** (OS setting): there is no fly-in animation, and everything else works.

**US2 — catalog**:
- `/juegos` shows three games.
- `/juegos/el-o-la` shows "Lista 1…" cards with the topic and word count only.
- Signed out, every address shows the sign-in invitation.
- With no sets (delete them), a friendly empty message is shown.

**US3 — teacher** (panel → **Juegos** → "¿El o la?"):
1. **Nueva lista**. Paste:
   ```text
   el mapa
   La Mano
     la  foto
   la cometa (juguete)
   mapa sin artículo
   ```
   Four rows are added, and line 5 is listed as not recognized. Add rows until there are 10 or more; the count is shown.
2. Type the same word twice with no hint: both rows are flagged and **Guardar** is disabled. Give one of them a hint and the flag clears.
3. Save. The set appears last in the public list. Press **Probar** and play it.
4. Edit a note while a player is mid-round in another tab. The player's next sort shows "Esta lista ha cambiado".
5. Move the set to position 1, then down with ↓. The public list follows.
6. Delete it after confirming. It is gone from the public list, and a player still on its page gets "Esta lista ya no existe".
