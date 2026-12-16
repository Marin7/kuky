# Quickstart: validating "El intruso"

The data shapes are in [data-model.md](data-model.md) and the endpoints in [contracts/api.md](contracts/api.md).

## Prerequisites

- The local setup from `CLAUDE.md`: PostgreSQL 18 `kuky_dev` and Mailpit.
- An ADMIN account (the `app.scheduling.teacher-email` account) and one ordinary account (role USER is enough).

## Setup

1. Start the back end, which applies V71 on start:
   ```bash
   cd back-end && ./gradlew bootRun --args='--spring.profiles.active=local'
   ```
   Expected: Flyway reports `V71__odd_one_out_sets` applied.
2. Seed by hand:
   ```bash
   psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/games_seed.sql
   ```
   Expected: one set "Mezcla" with 6 groups is added. Running the seed again adds nothing, and the other games' samples are not duplicated.
3. Start the front end: `cd front-end && npm run dev` → http://localhost:8080

## Automated checks

```bash
cd back-end && ./gradlew test --tests '*OddOneOutRulesTest' --tests '*GameTextTest'
cd front-end && npm run lint && npm run build
```

`OddOneOutIntegrationTest` runs in CI against Postgres. It covers access (401/403), CRUD, validation, move and compaction, the version check, an unknown group/item → 422, and the absence of intruders and explanations in list/start responses.

## Browser checks

### Story 1 — play a round (signed in as the USER account)

1. Open `/juegos/el-intruso` and then "Lista 1". On the start screen "Sin límite" is preselected; press **Empezar**.
2. Check the network tab: the start response has items but no `intruderId` and no `explanation`.
3. Pick the intruder with the mouse. Expected: green + check icon, the explanation shows, and the next group comes after ~2 s. Repeat and press Enter right away: it moves on at once.
4. Pick a wrong item with key `2`. Expected: the picked item turns red + X, the intruder green + check, the explanation shows, and the game waits. Keys 1–4 do nothing now; Enter continues.
5. Double-click an item quickly. Expected: only one pick request is sent.
6. Finish the round. Expected: right/wrong counts, time used, and every group listed with the wrong ones first.
7. Press **Repasar fallos**. Expected: only the wrong groups are played, in a new order. Answer all of them right: the result offers no **Repasar fallos**.
8. **Jugar otra vez**: the groups and items come in a different order from the last round.
9. Choose 2 min and let it run out mid-group. Expected: the round ends within 1 s; the current and remaining groups show "Sin responder" with their items but **no intruder highlighted and no explanation**. No reveal request is made. **Repasar fallos** includes them.
10. There is no Terminar button anywhere during play.
11. **Siguiente** opens Lista 2 (create one in Story 3 first); after the last list it returns to the list page.

### Errors

- In a second tab, edit the set as the teacher, then pick in the first tab. Expected: "Esta lista ha cambiado" + **Jugar otra vez**.
- Delete the set, then pick. Expected: "Esta lista ya no existe" + a link back to the list.
- Stop the back end, then pick. Expected: "No se pudo comprobar, inténtalo de nuevo"; the group stays in play.
- With curl as the USER account: a pick with an `itemId` from another group → 422; an empty body → 400; a malformed set id → 404.

### Accessibility and layout

- Play a whole round with the keyboard only (Tab, 1–4, Enter).
- With a screen reader: each pick result and the explanation are announced via the live region, and the timer only at its intervals.
- Turn on "reduce motion" in the OS: no transitions between groups.
- At a 375 px width with touch emulation: the 4 items, progress, counts and timer fit without horizontal scrolling.

### Story 2 — Juegos area

- `/juegos` lists five games including "El intruso" with its icon, description and how-to-play.
- Signed out, `/juegos/el-intruso` and `/juegos/el-intruso/{id}` show the sign-in invitation; after signing in it returns to the page. `/api/v1/games/odd-one-out/sets` → 401.
- The page source has `noindex, nofollow`; `/robots.txt` still has `Disallow: /juegos`.
- With no sets (delete them all): a friendly "no lists yet" message.

### Story 3 — teacher (ADMIN account, `/panel` → Juegos)

1. The **El intruso** section lists the sample set with ↑/↓, move-to-position, delete and **Probar**.
2. **Nueva lista**: paste
   ```text
   perro, gato, *mesa*, caballo | La mesa no es un animal.
     ser ,estar, *haber*,  ir
   rojo, verde, azul
   uno, *dos*, *tres*, cuatro
   ```
   Expected: lines 1–2 become rows (spaces cleaned, line 2 without an explanation); line 3 is rejected ("needs 4 items") and line 4 too ("exactly one starred item").
3. Type "Café" and "cafe" in one row: a duplicate error on that row, and saving is blocked. Type "año" and "ano": no error.
4. Type "sí, claro" in an item: the forbidden-character error shows.
5. Save with 4 groups: the count error shows (5–30). Add a 5th group and save: the set appears last in the public list.
6. Move it to position 1: the public list follows. **Probar** plays it.
7. Delete it after confirming: it disappears and the remaining sets are numbered 1..n again.
8. As the USER account, `POST /api/v1/admin/games/odd-one-out/sets` → 403.
