# Quickstart: Course Progress Tracking

## Prerequisites

- Local Postgres + Mailpit as in `CLAUDE.md`. The back-end runs with the `local` profile on :8081 (Flyway applies `V57`), and the front-end runs `npm run dev` on :8080.
- Teacher account (ADMIN) plus a second ordinary account (USER role is enough, per R4).
- Content in course **A1**:
  - Unit **U1**: lesson **L1** (3 pages; page 2 has an `ACTIVITY` with 2 linked buttons, page 3 has a `FILL_ANSWER` and a `MATCHING`), lesson **L-empty** (no pages), lesson **L2** (THEORY).
  - Unit **U2**: no lessons.

## Scenarios

| # | Steps | Expected |
|---|-------|----------|
| 1 | Signed out, open L1 page 1 | Previous/next bar as today, plus the sign-in note; no **Continuar**. `/cursos/a1` shows no progress. |
| 2 | Sign in as the second account, open L1 page 1 | **Continuar** enabled (no activities). Click → page 2; the page-1 button carries a completed mark. |
| 3 | On page 2 | **Continuar** disabled with the reason shown. Answer wrongly: still disabled. Answer right: enabled at once, with no reload. Click → page 3. |
| 4 | On page 3 | Complete the fill-in by using **Mostrar respuesta** after 3 wrong tries; **Continuar** stays disabled until the matching is also done (right check or reveal). Click → skips L-empty and lands on L2 (theory) page 1. |
| 5 | On L2 (theory) | **Continuar** at the bottom; click → unit page `/unidades/{U1}` (no non-empty lesson follows). |
| 6 | Unit page U1 | L1 shows 3 de 3 with a completed mark; L-empty shows no bar; L2 shows 1 de 1. |
| 7 | Course page A1 | Header: 4 de 4 páginas, full bar. U1 completed; U2 shows no bar ("sin contenido"). |
| 8 | Back to L1 page 2 | "Completada" mark, the activity is fresh, **Continuar** disabled until it is solved again (clarification Q5). Answer wrongly and leave with the page numbers: counts unchanged. |
| 9 | Within one visit: page 2 → page 3 → back to page 2 | Page-2 activity is fresh again (remount by page key). |
| 10 | Double-click **Continuar** quickly / reload | One completion only (`completedAt` unchanged in the PUT response). |
| 11 | As teacher: add a page to L1 | Course page now shows 4 de 5; U1 is no longer completed. Delete that page → back to 4 de 4. |
| 12 | Move L1 to unit U2 | U1 and U2 counts follow the lesson. |
| 13 | Stop the back-end and click **Continuar** | Error message, stays on the page, no completed mark; restart and retry → saved. |
| 14 | Clear the auth cookie in devtools, click **Continuar** | "Session expired" message, not saved. |
| 15 | Phone width (375 px) | Bars and the **Continuar** bar wrap cleanly; buttons keep usable sizes. |

## API spot-checks

The calls below are typed in the browser devtools console while signed in at http://localhost:8080, so the auth cookie goes with them:

```js
await fetch("http://localhost:8081/api/v1/me/progress/courses/a1", {credentials:"include"}).then(r => r.json())
await fetch("http://localhost:8081/api/v1/me/progress/pages/<pageId>", {method:"PUT", credentials:"include"}).then(r => r.json())
```

Signed out, the same calls answer `401 UNAUTHENTICATED`.

## Automated

```bash
cd back-end && ./gradlew build   # compiles; ProgressIntegrationTest runs in CI against Postgres
cd front-end && npm run build && npm run lint
```
