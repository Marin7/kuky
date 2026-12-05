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
  max = MAX_PER_ROW,
): Layout | null {
  if (id === targetId || !locate(rows, id)) return null;
  const target = locate(rows, targetId);
  if (!target) return null;
  const without = rows.map((row) => row.filter((x) => x !== id));
  const targetRow = without[target[0]];
  if (targetRow.length >= max) return null;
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
export function joinPreviousRow(
  rows: Layout,
  id: string,
  max = MAX_PER_ROW,
): Layout | null {
  const at = locate(rows, id);
  if (!at || at[0] === 0) return null;
  const previous = rows[at[0] - 1];
  return moveBeside(rows, id, previous[previous.length - 1], "right", max);
}

/** Joins the start of the row below (if it has room). */
export function joinNextRow(
  rows: Layout,
  id: string,
  max = MAX_PER_ROW,
): Layout | null {
  const at = locate(rows, id);
  if (!at || at[0] === rows.length - 1) return null;
  return moveBeside(rows, id, rows[at[0] + 1][0], "left", max);
}

// --- Groups (spec 068) -----------------------------------------------------------------------
// A page arrangement is the top-level rows plus, for every group block, that group's own rows of
// children (rows of 1–2; an empty list for an empty group; a block id that is a key of `groups`
// IS a group). Same contract as the row functions: return a NEW arrangement, or `null` when the
// move is not allowed or would change nothing. The row functions above also work inside a group
// (pass its rows and GROUP_MAX_PER_ROW).

/** Mirror PageLayout.MAX_GROUP_CHILDREN / MAX_GROUP_PER_ROW in the back-end — keep identical. */
export const GROUP_MAX_CHILDREN = 10;
export const GROUP_MAX_PER_ROW = 2;

export interface Arrangement {
  rows: Layout;
  groups: Record<string, Layout>;
  /**
   * Ids that can never become a child of a group (activities: they are top-level containers of
   * their own, managed apart from `groups`). Set by the builder on a fresh arrangement.
   */
  noGroup?: string[];
}

export function arrangementsEqual(a: Arrangement, b: Arrangement): boolean {
  const ak = Object.keys(a.groups);
  return (
    layoutsEqual(a.rows, b.rows) &&
    ak.length === Object.keys(b.groups).length &&
    ak.every(
      (k) =>
        b.groups[k] !== undefined && layoutsEqual(a.groups[k], b.groups[k]),
    )
  );
}

function finish(before: Arrangement, after: Arrangement): Arrangement | null {
  const groups: Record<string, Layout> = {};
  for (const [g, rows] of Object.entries(after.groups)) {
    groups[g] = rows.filter((row) => row.length > 0);
  }
  const clean = { rows: after.rows.filter((row) => row.length > 0), groups };
  return arrangementsEqual(before, clean) ? null : clean;
}

/** The group a block is a child of, or null (top-level or unknown). */
export function groupOf(arr: Arrangement, id: string): string | null {
  for (const [groupId, rows] of Object.entries(arr.groups)) {
    if (rows.some((row) => row.includes(id))) return groupId;
  }
  return null;
}

/** Number of children of a group. */
export function childCount(arr: Arrangement, groupId: string): number {
  return (arr.groups[groupId] ?? []).reduce((n, row) => n + row.length, 0);
}

/** Lifts a top-level row move (the functions above) to an arrangement. */
export function withRows(
  arr: Arrangement,
  rows: Layout | null,
): Arrangement | null {
  return rows ? { rows, groups: arr.groups } : null;
}

/** Lifts a move inside one group's rows to an arrangement. */
export function withGroupRows(
  arr: Arrangement,
  groupId: string,
  rows: Layout | null,
): Arrangement | null {
  return rows
    ? { rows: arr.rows, groups: { ...arr.groups, [groupId]: rows } }
    : null;
}

function removeFromEverywhere(arr: Arrangement, id: string): Arrangement {
  const groups: Record<string, Layout> = {};
  for (const [g, rows] of Object.entries(arr.groups)) {
    groups[g] = rows.map((row) => row.filter((x) => x !== id));
  }
  return { rows: arr.rows.map((row) => row.filter((x) => x !== id)), groups };
}

/** True when `groupId` can take one more child (a block already inside it does not count twice). */
function hasRoom(arr: Arrangement, groupId: string, id: string): boolean {
  const inside = (arr.groups[groupId] ?? []).some((row) => row.includes(id));
  return inside || childCount(arr, groupId) < GROUP_MAX_CHILDREN;
}

/**
 * Puts a top-level block or a child of another group into `groupId` as its own row inserted before
 * `rowIndex` (default: at the end). Refuses a group, a full group or an unknown group.
 */
export function moveIntoGroup(
  arr: Arrangement,
  id: string,
  groupId: string,
  rowIndex?: number,
): Arrangement | null {
  if (id === groupId || id in arr.groups || !(groupId in arr.groups))
    return null;
  if (arr.noGroup?.includes(id)) return null;
  if (!hasRoom(arr, groupId, id)) return null;
  const without = removeFromEverywhere(arr, id);
  const target = without.groups[groupId];
  const at = Math.max(0, Math.min(rowIndex ?? target.length, target.length));
  return finish(arr, {
    rows: without.rows,
    groups: {
      ...without.groups,
      [groupId]: [...target.slice(0, at), [id], ...target.slice(at)],
    },
  });
}

/**
 * Puts a block beside a child of a group (its left or right), in that child's row; refuses a full
 * group or a row that would exceed GROUP_MAX_PER_ROW. The block may come from anywhere.
 */
export function moveBesideInGroup(
  arr: Arrangement,
  id: string,
  targetId: string,
  side: "left" | "right",
): Arrangement | null {
  const groupId = groupOf(arr, targetId);
  if (!groupId || id === targetId || id in arr.groups) return null;
  if (arr.noGroup?.includes(id)) return null;
  if (!hasRoom(arr, groupId, id)) return null;
  const without = removeFromEverywhere(arr, id);
  const rows = without.groups[groupId];
  const r = rows.findIndex((row) => row.includes(targetId));
  if (r < 0 || rows[r].length >= GROUP_MAX_PER_ROW) return null;
  const at = rows[r].indexOf(targetId) + (side === "right" ? 1 : 0);
  const next = rows.map((row, i) =>
    i === r ? [...row.slice(0, at), id, ...row.slice(at)] : row,
  );
  return finish(arr, {
    rows: without.rows,
    groups: { ...without.groups, [groupId]: next },
  });
}

/**
 * Takes a child out of its group into its own new top-level row inserted before `rows[rowIndex]`
 * (default: right after the group's row). `rowIndex` refers to the rows before the move.
 */
export function moveOutOfGroup(
  arr: Arrangement,
  id: string,
  rowIndex?: number,
): Arrangement | null {
  const groupId = groupOf(arr, id);
  if (!groupId) return null;
  const groupRow = arr.rows.findIndex((row) => row.includes(groupId));
  const at = Math.max(0, Math.min(rowIndex ?? groupRow + 1, arr.rows.length));
  const without = removeFromEverywhere(arr, id);
  // Removing a child never changes the top-level rows, so `at` still points at the right place.
  return finish(arr, {
    rows: [...without.rows.slice(0, at), [id], ...without.rows.slice(at)],
    groups: without.groups,
  });
}

/**
 * Puts the block into the nearest group above (-1) or below (+1) its position that has room: for a
 * top-level block, searching the rows before/after its own; for a child, the rows before/after
 * its group's row.
 */
export function moveToAdjacentGroup(
  arr: Arrangement,
  id: string,
  dir: -1 | 1,
): Arrangement | null {
  if (id in arr.groups) return null;
  const own = groupOf(arr, id);
  const anchorRow = arr.rows.findIndex((row) => row.includes(own ?? id));
  if (anchorRow < 0) return null;
  for (let r = anchorRow + dir; r >= 0 && r < arr.rows.length; r += dir) {
    const candidates = dir < 0 ? [...arr.rows[r]].reverse() : arr.rows[r];
    for (const candidate of candidates) {
      if (candidate in arr.groups && hasRoom(arr, candidate, id)) {
        return moveIntoGroup(arr, id, candidate);
      }
    }
  }
  return null;
}

/** Drop on a top-level "new row" zone: works for top-level blocks and for children. */
export function moveToNewRowAny(
  arr: Arrangement,
  id: string,
  rowIndex: number,
): Arrangement | null {
  return groupOf(arr, id)
    ? moveOutOfGroup(arr, id, rowIndex)
    : withRows(arr, moveToNewRow(arr.rows, id, rowIndex));
}

/** Drop beside a top-level block: a child is first taken out of its group (as its own row). */
export function moveBesideAny(
  arr: Arrangement,
  id: string,
  targetId: string,
  side: "left" | "right",
): Arrangement | null {
  if (!groupOf(arr, id)) {
    return withRows(arr, moveBeside(arr.rows, id, targetId, side));
  }
  const out = moveOutOfGroup(arr, id, arr.rows.length);
  if (!out) return null;
  const moved = moveBeside(out.rows, id, targetId, side);
  return moved ? { rows: moved, groups: out.groups } : null;
}
