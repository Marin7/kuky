# Quickstart: Letter-wheel word game ("La rueda de letras")

These checks prove the feature works end to end. Details are in [contracts/api.md](contracts/api.md) and [data-model.md](data-model.md).

## Prerequisites

- The local setup from `CLAUDE.md`: PostgreSQL `kuky_dev`, Mailpit.
- Back end on the `local` profile, which applies `V68__letter_wheels.sql`:
  ```bash
  cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'
  ```
- Seed the **dev-only** sample data. The script now also inserts the 27-letter wheel "Palabras básicas", but only when `letter_wheels` is empty:
  ```bash
  psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/games_seed.sql
  ```
- Front end: `cd front-end && npm run dev` (http://localhost:8080).
- Two accounts: the teacher (ADMIN) and an ordinary `USER`.

## Automated checks

```bash
cd back-end && ./gradlew test --tests '*GameTextTest*' --tests '*LetterWheelRulesTest*' --tests '*GuessWordRulesTest*'   # pure, run locally
cd back-end && ./gradlew build                     # LetterWheelIntegrationTest runs in CI
cd front-end && npm run lint && npm run build
```

`LetterWheelRulesTest` must cover:
- fit: "ÁRBOL" starts with A; "ESPAÑA" contains Ñ but not N; "ÑANDÚ" does not start with N
- fewer than 10 letters, or a duplicate letter → refused
- matching: "arbol" = "ÁRBOL"; "espana" ≠ "ESPAÑA"; extra spaces are ignored
- judging:
  - a `WRONG` letter carries its word
  - `PENDING` and `RIGHT` letters carry none while `PLAYING`
  - every letter carries its word once `end = true` or none is pending
- invalid history: a letter twice, a letter not in play, a blank answer, too many answers → 422

`LetterWheelIntegrationTest` must cover:
- signed out → 401; USER can play; USER on admin endpoints → 403
- create, edit, move-to-position, delete and compaction
- a stale `version` → 409 `LETTER_WHEEL_CHANGED`; a deleted wheel → 404
- no word in the list or start responses; in `play` responses, words only as allowed above

## Browser checks (constitution: verify in a running browser)

Sign in as the `USER` account unless stated otherwise.

### Story 1: play a wheel

1. Header games icon → **Juegos**: both games are listed. Open **La rueda de letras**, then "Rueda 1 · Palabras básicas · 27 letras".
2. Start screen: "Sin tiempo" is selected. Press **Empezar**.
   - The ring shows 27 letters, with A active.
   - The clue reads "Empieza por A".
   - The counters show 0 right, 0 wrong, 27 pending.
3. Type the right word without accents and press Enter.
   - A turns green with a check, and the right count is 1.
   - B becomes active in under half a second.
4. At B, type a wrong word.
   - B turns red with a cross.
   - "La respuesta era: …" is shown with **Continuar**.
   - After about 3 s, or on Enter, C becomes active.
5. Press **Pasar** at C and at D.
   - Both stay pending (outline), and E becomes active.
   - Answer up to Z. After Z, **C** comes back, then D.
6. With one letter left, press **Pasar**: the same letter stays active. Answer it: the result screen shows the counts and every letter's word, with the typed text for wrong ones.
7. **Jugar otra vez** → start screen of the same wheel. **Siguiente** on the last wheel → back to the list.
8. Start again and press **Terminar** → confirm: the result shows the remaining letters as not answered.
9. DevTools, Network: the start and list responses contain no word, and `play` responses contain words only on `WRONG` letters until `FINISHED`.

### Story 2: timer

1. Choose **3 min** and press Empezar. The countdown is visible and changes look at 0:30.
2. Switch to another tab for 20 s and come back. The time went down by about 20 s.
3. Let it reach 0. The input stops and the result shows pending letters as not answered, within 1 s.
4. Play a timed game to the end before time runs out. The result shows the time left.

### Story 3: catalog and access

1. Sign out and open `/juegos/rueda-de-letras`. You see the sign-in invitation; sign in and you return to that page.
2. With no wheels (delete them as the teacher), the list shows the "no wheels yet" message.

### Story 4: teacher

As the teacher, open Panel → **Juegos** → **La rueda de letras**.
1. **Nueva rueda**: the editor has 27 rows (A … N, Ñ, O … Z) and a "N de 27 letras" counter.
2. Fill in 9 rows and save: you're told at least 10 letters are needed. Fill a 10th: it saves and appears last in the public list.
3. In row B, set "Empieza por" with the word "CASA": the row is flagged and Guardar is disabled. Switch the row to "Contiene" with "CABRA": it's valid.
4. A row with a word and no clue is flagged.
5. Edit a wheel while a player is mid-game in another browser. That player's next answer shows "Esta rueda ha cambiado" with **Jugar otra vez**.
6. Use ↑/↓ and "Mover a la posición 1": the public list follows.
7. Delete with confirmation: the wheel disappears.
8. **Probar** opens the wheel's play page.

### Phone width (375 px)

The ring with 27 letters, the clue, the answer box and the buttons fit without horizontal scrolling. When the on-screen keyboard opens, the clue and the input stay visible.

### Accessibility

Keyboard only:
- Tab to the input; Enter confirms; there is a button for **Pasar**.
- A screen reader announces the active letter with its hint and clue, and each result.
- Timer announcements happen at 1:00, 0:30 and 0:10 only.
- Turn on reduced motion: no animations.
