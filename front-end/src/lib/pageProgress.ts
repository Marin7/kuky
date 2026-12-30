// Spec 078: which blocks of a lesson page gate "Continuar". The public lesson already leaves out
// activities that are not playable, and activities never sit inside groups, so the top-level
// activity blocks of the page are exactly the activities a learner sees.
// Spec 080: flip cards gate it too (each must be turned once). They may sit inside groups, so
// group children are looked at as well; the public lesson already leaves out incomplete cards.
// Spec 086: a sort activity gates it like the other activities (right or revealed).
// Spec 087: so does a classify activity.
// Spec 089: and a find-the-errors activity.
// Spec 098: and a chat (every reply sent or revealed, every message on screen).
// Spec 099: and a face-to-face scene, in the same way.
import type { PageBlock } from "@/lib/pageBlocks";

export const ACTIVITY_BLOCK_TYPES: ReadonlySet<PageBlock["type"]> = new Set([
  "ACTIVITY",
  "FILL_ANSWER",
  "MULTI_BLANK",
  "MATCHING",
  "SORT",
  "CLASSIFY",
  "FIND_ERRORS",
  "CHAT",
  "SCENE",
  "DRAG_DROP_LINKED",
]);

/** Ids of the page's flip cards, top level and inside groups, in reading order. */
export function requiredFlipCardIds(blocks: PageBlock[]): string[] {
  return blocks.flatMap((b) =>
    b.type === "FLIP_CARD"
      ? [b.id]
      : b.type === "GROUP"
        ? b.children.flatMap((c) => (c.type === "FLIP_CARD" ? [c.id] : []))
        : [],
  );
}

/**
 * Ids of everything on the page that must be done before "Continuar" is enabled: the activities
 * (completed) and the flip cards (turned once).
 */
export function requiredActivityIds(blocks: PageBlock[]): string[] {
  return [
    ...blocks.filter((b) => ACTIVITY_BLOCK_TYPES.has(b.type)).map((b) => b.id),
    ...requiredFlipCardIds(blocks),
  ];
}
