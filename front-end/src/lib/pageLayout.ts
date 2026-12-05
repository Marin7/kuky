// Pure arrangement logic for a lesson page's blocks: a layout is `string[][]` — rows top to
// bottom, each a left-to-right list of block ids. Every function returns a NEW layout without
// empty rows, or `null` when the move is not allowed or would change nothing.
// The builder's drag-and-drop and its move buttons both go through these.

/** Mirrors PageLayout.MAX_PER_ROW in the back-end — keep identical. */
export const MAX_PER_ROW = 3;

export type Layout = string[][];

export function layoutsEqual(a: Layout, b: Layout): boolean {
  return (
    a.length === b.length &&
    a.every(
      (row, r) =>
        row.length === b[r].length && row.every((id, c) => id === b[r][c]),
    )
  );
}

function locate(rows: Layout, id: string): [number, number] | null {
  for (let r = 0; r < rows.length; r++) {
    const c = rows[r].indexOf(id);
    if (c >= 0) return [r, c];
  }
  return null;
}

function result(before: Layout, after: Layout): Layout | null {
  const clean = after.filter((row) => row.length > 0);
  return layoutsEqual(before, clean) ? null : clean;
}

/**
 * Puts the block alone in a new row inserted before `rows[rowIndex]` (`rowIndex === rows.length`
 * appends). `rowIndex` always refers to the layout as it is BEFORE the move.
 */
export function moveToNewRow(
  rows: Layout,
  id: string,
  rowIndex: number,
): Layout | null {
  if (!locate(rows, id) || rowIndex < 0 || rowIndex > rows.length) return null;
  const without = rows.map((row) => row.filter((x) => x !== id));
  const after = [
    ...without.slice(0, rowIndex),
    [id],
    ...without.slice(rowIndex),
  ];
  return result(rows, after);
}

/** Puts the block in the target's row, on its left or right; refuses a row that would exceed 3. */
export function moveBeside(
  rows: Layout,
  id: string,
  targetId: string,
  side: "left" | "right",
): Layout | null {
  if (id === targetId || !locate(rows, id)) return null;
  const target = locate(rows, targetId);
  if (!target) return null;
  const without = rows.map((row) => row.filter((x) => x !== id));
  const targetRow = without[target[0]];
  if (targetRow.length >= MAX_PER_ROW) return null;
  const at = targetRow.indexOf(targetId) + (side === "right" ? 1 : 0);
  const after = without.map((row, r) =>
    r === target[0] ? [...row.slice(0, at), id, ...row.slice(at)] : row,
  );
  return result(rows, after);
}

function swapRows(rows: Layout, a: number, b: number): Layout {
  const copy = rows.map((row) => [...row]);
  [copy[a], copy[b]] = [copy[b], copy[a]];
  return copy;
}

/** One step up: leaves a shared row (alone, above it) or swaps with the row above. */
export function moveUp(rows: Layout, id: string): Layout | null {
  const at = locate(rows, id);
  if (!at) return null;
  const [r] = at;
  if (rows[r].length > 1) return moveToNewRow(rows, id, r);
  return r > 0 ? swapRows(rows, r, r - 1) : null;
}

/** One step down: leaves a shared row (alone, below it) or swaps with the row below. */
export function moveDown(rows: Layout, id: string): Layout | null {
  const at = locate(rows, id);
  if (!at) return null;
  const [r] = at;
  if (rows[r].length > 1) return moveToNewRow(rows, id, r + 1);
  return r < rows.length - 1 ? swapRows(rows, r, r + 1) : null;
}

function swapInRow(rows: Layout, id: string, delta: -1 | 1): Layout | null {
  const at = locate(rows, id);
  if (!at) return null;
  const [r, c] = at;
  const d = c + delta;
  if (d < 0 || d >= rows[r].length) return null;
  const copy = rows.map((row) => [...row]);
  [copy[r][c], copy[r][d]] = [copy[r][d], copy[r][c]];
  return copy;
}

export const moveLeft = (rows: Layout, id: string) => swapInRow(rows, id, -1);
export const moveRight = (rows: Layout, id: string) => swapInRow(rows, id, 1);

/** Joins the end of the row above (if it has room). */
export function joinPreviousRow(rows: Layout, id: string): Layout | null {
  const at = locate(rows, id);
  if (!at || at[0] === 0) return null;
  const previous = rows[at[0] - 1];
  return moveBeside(rows, id, previous[previous.length - 1], "right");
}

/** Joins the start of the row below (if it has room). */
export function joinNextRow(rows: Layout, id: string): Layout | null {
  const at = locate(rows, id);
  if (!at || at[0] === rows.length - 1) return null;
  return moveBeside(rows, id, rows[at[0] + 1][0], "left");
}
