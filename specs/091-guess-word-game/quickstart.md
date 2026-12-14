# Quickstart: Games section and "Adivina la palabra"

These checks prove the feature works end to end. Details are in [contracts/api.md](contracts/api.md) and [data-model.md](data-model.md).

## Prerequisites

- The local setup from `CLAUDE.md`: PostgreSQL `kuky_dev`, Mailpit.
- Back end on the `local` profile, which applies `V67__guess_word_words.sql`:
  ```bash
  cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'
  ```
- Seed the **dev-only** sample words (MARIPOSA, CANCIÓN, PINGÜINO, ARCO IRIS). The script does nothing if the table already has words:
  ```bash
  psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/games_seed.sql
  ```
- Front end: `cd front-end && npm run dev` (http://localhost:8080).
- Two accounts: the teacher (`app.scheduling.teacher-email`, ADMIN) and an ordinary `USER`.

## Automated checks

```bash
cd back-end && ./gradlew test --tests '*GuessWordRulesTest*'   # pure rules, runs locally
cd back-end && ./gradlew build                                   # integration tests run in CI
cd front-end && npm run lint && npm run build
```

`GuessWordRulesTest` must cover:
- folding: A reveals Á; U reveals Ú and Ü; N ≠ Ñ
- a repeated letter is free
- 6 wrong letters → `LOST`
- the last letter → `WON`
- Resolver right, with or without accents or capitals → `WON`
- Resolver wrong → −1 life; the same wrong word again is free
- moves after the end are ignored
- normalization and every character rule

`GuessWordIntegrationTest` must cover:
- 401 signed out on all `/games/**` endpoints; 403 for non-admins on the admin endpoints
- the list never contains `word` or `description`
- `play` never returns `word` (or a full `char` set) while `PLAYING`
- duplicate → 409
- move to the first, middle and last position, and out-of-range values clamped
- delete compacts the positions

## Browser checks

### US1: Play (signed in as the ordinary user)

1. Open `/juegos/adivina-la-palabra`, then **Palabra 1** (MARIPOSA). Expect the clue, 8 empty tiles, 6 hearts, and a keyboard with Ñ.
2. Press **A**: two tiles show A, the A key turns green and is disabled, and you still have 6 lives.
3. Type **T** on the physical keyboard: one heart turns grey, the T key is red, and the announcement says 5 lives left.
4. Press **Resolver**, type `mariposa`, then **Comprobar**: the round is won, the full word is shown, and the keyboard is replaced by **Jugar otra vez** / **Siguiente**.
5. **Jugar otra vez**, then lose with six wrong letters: the round is lost and the missing letters are shown in a different colour.
6. Resolver with a wrong word, then the same word again: the first costs one life; the second says "Ya probado" and costs nothing. Resolver with `123` is refused and costs nothing.
7. CANCIÓN: **O** reveals Ó. Also check that **N** does not reveal an Ñ, using a teacher word such as AÑO.
8. PINGÜINO: **U** reveals Ü. ARCO IRIS: the space shows as a gap from the start.
9. In DevTools → Network, confirm that no response contains `MARIPOSA` before the round ends (SC-006).
10. Resize to 375 px wide: the clue, tiles, hearts and keyboard all fit without horizontal scrolling (SC-005). With reduced motion on in the OS, there are no flip or shake animations.
11. Start MARIPOSA, guess one letter, then (as the teacher in another browser) edit its description. The next guess shows "Esta palabra ha cambiado"; **Jugar otra vez** starts fresh with the new clue.

### US2: Find the games

1. On a wide screen, the header shows the games icon after B2, behind its own divider; its accessible name is "Juegos". On a phone, the menu has a "Juegos" entry after the courses.
2. `/juegos` shows the "Adivina la palabra" card with its description and how-to-play text.
3. The list shows "Palabra 1…4" with letter counts only. **Palabra al azar** starts a random word; after it, **Siguiente** starts another random word, never the same one.
4. From the list: **Siguiente** after Palabra 2 opens Palabra 3; after the last word it goes back to the list.
5. Signed out: the icon is still visible. `/juegos`, the list and a word URL all show the sign-in invitation and no word data. Signing in from the invitation returns you to that page (`?volver=`).
6. With the table emptied (or on a fresh database without the seed), the list shows "Todavía no hay palabras" and no random button.

### US3: Teacher (signed in as the teacher)

1. `/panel` → **Juegos** tab → "Adivina la palabra": the seeded words appear with their position, word, description and letter count.
2. Add `canción` again: 409 duplicate message. Add `año` with a description: it is stored as AÑO, appears last, and shows on the player's list at once.
3. Add `hola!`: refused, naming `!`. Add `a`: refused (fewer than 2 letters).
4. Edit AÑO's description: a new round shows the new clue.
5. Move AÑO to position 1 with the position field: both lists show it first. ↑/↓ move it by one.
6. **Jugar** opens the board for that word. Delete it (with confirmation): it is gone and the positions close up.
7. Optional (SC-007): insert 500 words with a quick SQL loop, then check that both lists open in under 2 s and that moving the last word to position 1 is quick.
