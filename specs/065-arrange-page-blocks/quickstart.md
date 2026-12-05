# Quickstart: validating Arrange Page Elements

Prerequisites: local PostgreSQL + `back-end` (`local` profile), `npm run dev` in `front-end/`, an ADMIN account, a lesson page with at least a text block, an image and a button. See `CLAUDE.md`.

## 1. Unit tests (no DB)

```powershell
cd back-end; ./gradlew test --tests "*PageLayoutTest"
```

Expected: valid layouts accepted; empty row, row of 4, duplicate/missing/unknown id rejected.

## 2. Static checks

```powershell
cd front-end; npm run lint; npm run build
```

## 3. Teacher flow (browser, `/panel/paginas/{pageId}`)

1. Open a pre-existing page → blocks appear as separate full-width rows, same as before. (FR-007, SC-004)
2. Drag the button above the text block → drop line shows where it lands; on release it moves; reload → same order. (US1-1…3)
3. Start a drag and press Escape / drop outside → nothing changes. Click a grip without moving ≥ 6 px → nothing changes. (US1-5/6)
4. Drag the image onto the **right half** of the text block → one row, two equal columns; reload → persists. (US2-1/6)
5. Drag a third block beside them → three columns; a fourth beside a full row → no beside zone, hint "máximo 3 por fila". (US2-2/3)
6. Drag one block out to between rows → row splits, no gap or overlap. Delete a block from a row → the rest close up. (US2-4/5, edge cases)
7. Without dragging: use ↑ ↓ ← → / join / separate buttons to reach the same layouts by keyboard only. (US1-7, SC-006)
8. Stop the back-end and drop a block → the block snaps back and an error shows; restart and retry. While a save is in flight, trying to navigate away shows the leave warning. (FR-006, FR-015)
9. Open a block's editor → drag handles/move buttons disabled until it is closed.

## 4. Visitor flow (signed out, `/lecciones/{lessonId}?pagina=N`)

1. Desktop width: rows appear exactly as arranged; a row of two has equal columns, aligned at the top. (US3-1, US2-7)
2. Resize to 360 px: each row stacks left-to-right in one column, no horizontal scroll, no overlap. (US3-2, SC-005)
3. A page never arranged looks unchanged. (US3-3)

## 5. API / authorization (integration tests, CI)

`PageBlockLayoutIntegrationTest`: valid layout persists and is visible publicly with `row`; 422 for missing/duplicate/unknown id, empty row, row of 4; 401/403 for non-teacher; create appends a new row; delete compacts rows; legacy rows backfilled (`row == position`).
