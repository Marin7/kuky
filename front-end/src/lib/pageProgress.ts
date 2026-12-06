// Spec 078: which blocks of a lesson page gate "Continuar". The public lesson already leaves out
// activities that are not playable, and activities never sit inside groups, so the top-level
// activity blocks of the page are exactly the activities a learner sees.
import type { PageBlock } from "@/lib/pageBlocks";

export const ACTIVITY_BLOCK_TYPES: ReadonlySet<PageBlock["type"]> = new Set([
  "ACTIVITY",
  "FILL_ANSWER",
  "MULTI_BLANK",
  "MATCHING",
  "DRAG_DROP_LINKED",
]);

/** Ids of the page's activities that must be completed before "Continuar" is enabled. */
export function requiredActivityIds(blocks: PageBlock[]): string[] {
  return blocks
    .filter((b) => ACTIVITY_BLOCK_TYPES.has(b.type))
    .map((b) => b.id);
}
