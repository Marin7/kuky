// Sort activity (spec 086) — pure helpers shared by the learner page, the builder try-it and the
// teacher preview. `sortItemKey` and `plainText` mirror the server's SortContent.itemKey and
// RichTextDocument.plainText — keep them identical: two items with the same key are interchangeable.
import {
  checkSort,
  revealSort,
  type BlockAudioRef,
  type PageBlock,
  type RichTextDoc,
  type RichTextNode,
  type SortPublicContent,
  type SortResult,
  type SortReveal,
} from "@/lib/pageBlocks";

/** Visible text of a rich-text document as one line (hard breaks and block ends become spaces). */
export function plainText(
  node: RichTextNode | RichTextDoc | null | undefined,
): string {
  const out: string[] = [];
  const walk = (n: RichTextNode | RichTextDoc | null | undefined) => {
    if (!n) return;
    if (n.type === "text") {
      out.push((n as RichTextNode).text ?? "");
      return;
    }
    if (n.type === "hardBreak") {
      out.push(" ");
      return;
    }
    (n.content ?? []).forEach(walk);
    out.push(" ");
  };
  walk(node);
  return out.join("").replace(/\s+/g, " ").trim();
}

/** The clip of a block of any type; empty when it has none. */
export function blockClip(block: PageBlock): BlockAudioRef {
  return "audioId" in block.content ? block.content : {};
}

/** What a learner sees and hears (spec 097) in an item; equal keys are interchangeable. */
export function sortItemKey(block: PageBlock): string {
  const look = lookKey(block);
  const { audioId } = blockClip(block);
  return audioId ? `${look}|audio:${audioId}` : look;
}

function lookKey(block: PageBlock): string {
  switch (block.type) {
    case "BUTTON":
      return `BUTTON:${block.content.label}`;
    case "TEXT":
      return `TEXT:${plainText(block.content)}`;
    case "IMAGE":
      return `IMAGE:${block.content.imageId}|${block.content.alt}`;
    default:
      return `${block.type}:${block.id}`;
  }
}

/** A short label for an item (screen readers, builder lists). Empty when it has no text of its own. */
export function sortItemLabel(block: PageBlock): string {
  switch (block.type) {
    case "BUTTON":
      return block.content.label;
    case "TEXT":
      return plainText(block.content);
    case "IMAGE":
      return block.content.alt;
    default:
      return "";
  }
}

/** The arrangement with positions `a` and `b` swapped. */
export function swapSlots<T>(arrangement: T[], a: number, b: number): T[] {
  if (a === b) return arrangement;
  const next = [...arrangement];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** Right/wrong per position: `order` (item per position) against `correct` (item ids in correct order). */
export function localSortCheck(
  correct: string[],
  blocksById: Map<string, PageBlock>,
  order: string[],
): boolean[] {
  const key = (id: string) => {
    const b = blocksById.get(id);
    return b ? sortItemKey(b) : id;
  };
  return correct.map(
    (id, i) => order[i] !== undefined && key(order[i]) === key(id),
  );
}

/** A shuffle of `correct` that is never key-equal to it (rotated by one when the draw is). */
export function localSortShuffle(
  correct: string[],
  blocksById: Map<string, PageBlock>,
): string[] {
  const shown = [...correct];
  for (let i = shown.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shown[i], shown[j]] = [shown[j], shown[i]];
  }
  if (
    shown.length > 1 &&
    localSortCheck(correct, blocksById, shown).every(Boolean)
  ) {
    shown.push(shown.shift() as string);
  }
  return shown;
}

export interface SortActions {
  check: (order: string[]) => Promise<SortResult>;
  reveal: () => Promise<SortReveal>;
}

/**
 * The check and reveal for a sort block: against the server for public content, or locally when the content
 * carries `itemIds` (admin content — the builder try-it and the teacher preview; no request).
 */
export function sortActions(
  blockId: string,
  content: SortPublicContent,
  blocksById: Map<string, PageBlock>,
): SortActions {
  const itemIds = content.itemIds;
  if (!itemIds) {
    return {
      check: (order) => checkSort(blockId, order),
      reveal: () => revealSort(blockId),
    };
  }
  const correct = itemIds.filter((id) => blocksById.has(id));
  const explanation = content.explanation ?? "";
  const withExplanation = explanation ? { explanation } : {};
  return {
    check: (order) => {
      const results = localSortCheck(correct, blocksById, order);
      const right = results.length > 0 && results.every(Boolean);
      return Promise.resolve({
        correct: right,
        results,
        ...(right ? withExplanation : {}),
      });
    },
    reveal: () => Promise.resolve({ order: correct, ...withExplanation }),
  };
}

/** Why a sort block cannot be shown to learners yet; empty when it is playable. */
export function sortMissing(
  itemIds: string[],
  blocksById: Map<string, PageBlock>,
): ("items" | "distinct")[] {
  const existing = itemIds.filter((id) => blocksById.has(id));
  if (existing.length < 2) return ["items"];
  const keys = new Set(
    existing.map((id) => sortItemKey(blocksById.get(id) as PageBlock)),
  );
  return keys.size < 2 ? ["distinct"] : [];
}
