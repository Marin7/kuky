// Pure helpers for the drag-and-drop activity's placements (spec 072): the chip id in each blank, or
// `null` when empty, in blank order. All return new arrays; used by the public view and the builder
// preview. Matching is by chip id, never by label.

import type { DragDropPlacements, DragDropPublicContent } from "./pageBlocks";

/** An empty arrangement for `blankCount` blanks. */
export function emptyPlacements(blankCount: number): DragDropPlacements {
  return Array.from({ length: blankCount }, () => null);
}

/**
 * Puts `chipId` into blank `index`, replacing whatever was there. With an exclusive bank the chip
 * leaves any blank it sat in; a reusable bank keeps it where it was (it can fill several blanks).
 */
export function placeChip(
  placements: DragDropPlacements,
  index: number,
  chipId: string,
  reusable: boolean,
): DragDropPlacements {
  if (index < 0 || index >= placements.length) return placements;
  const next = placements.map((id) => (!reusable && id === chipId ? null : id));
  next[index] = chipId;
  return next;
}

/** Empties blank `index` (the chip goes back to the bank). */
export function removeFromBlank(
  placements: DragDropPlacements,
  index: number,
): DragDropPlacements {
  if (index < 0 || index >= placements.length || placements[index] === null) {
    return placements;
  }
  const next = [...placements];
  next[index] = null;
  return next;
}

/** Swaps the contents of two blanks. */
export function swapBlanks(
  placements: DragDropPlacements,
  from: number,
  to: number,
): DragDropPlacements {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= placements.length ||
    to >= placements.length
  ) {
    return placements;
  }
  const next = [...placements];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Every blank holds a chip. */
export function isComplete(placements: DragDropPlacements): boolean {
  return placements.length > 0 && placements.every((id) => id !== null);
}

/** In an exclusive bank a placed chip is unavailable until removed; a reusable bank keeps all. */
export function isChipAvailable(
  chipId: string,
  placements: DragDropPlacements,
  reusable: boolean,
): boolean {
  return reusable || !placements.includes(chipId);
}

/**
 * Whether chips stay available after being placed: the server tells visitors (`bankReusable`); admin
 * content (builder preview) has no flag, so it is derived — some chip is accepted by two blanks.
 */
export function isBankReusable(content: DragDropPublicContent): boolean {
  if (content.bankReusable !== undefined) return content.bankReusable;
  const seen = new Set<string>();
  for (const blank of content.blanks ?? []) {
    for (const id of blank.correctBankIds) {
      if (seen.has(id)) return true;
      seen.add(id);
    }
  }
  return false;
}
