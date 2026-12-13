// Find-the-errors activity (spec 089) — pure helpers shared by the learner page, the builder try-it and the
// teacher preview. The local check mirrors the server's FindErrorsContent.check — keep them identical: blocks are
// judged by identity, and the results cover only the marked blocks.
import {
  FIND_ERRORS_ITEM_TYPES,
  FIND_ERRORS_MIN_ITEMS,
  checkFindErrors,
  revealFindErrors,
  type FindErrorsItemLink,
  type FindErrorsPublicContent,
  type FindErrorsResult,
  type FindErrorsReveal,
  type PageBlock,
} from "@/lib/pageBlocks";
import { flattenBlocks } from "@/lib/classifyActivity";

/** Why a find-the-errors activity is not playable yet (shown on the builder card). */
export type FindErrorsProblem = "FEW_ITEMS" | "NO_ERROR" | "NO_CORRECT";

/**
 * Marks or unmarks `id`. Unmarking is always allowed; marking when `errorCount` blocks are already marked is
 * refused (`capped: true`, marks unchanged).
 */
export function toggleMark(
  marked: string[],
  id: string,
  errorCount: number,
): { marked: string[]; capped: boolean } {
  if (marked.includes(id)) {
    return { marked: marked.filter((m) => m !== id), capped: false };
  }
  if (marked.length >= errorCount) return { marked, capped: true };
  return { marked: [...marked, id], capped: false };
}

/** The linked items that still exist as button, text or image blocks, in page reading order. */
export function existingFindErrorsItems(
  items: FindErrorsItemLink[],
  pageBlocks: PageBlock[],
): string[] {
  const linked = new Set(items.map((i) => i.id));
  const types: readonly string[] = FIND_ERRORS_ITEM_TYPES;
  return flattenBlocks(pageBlocks)
    .map((p) => p.block)
    .filter((b) => linked.has(b.id) && types.includes(b.type))
    .map((b) => b.id);
}

/** What an incomplete activity lacks (the server's isPlayable, spelled out). Empty = playable. */
export function findErrorsProblems(
  items: FindErrorsItemLink[],
  pageBlocks: PageBlock[],
): FindErrorsProblem[] {
  const existing = new Set(existingFindErrorsItems(items, pageBlocks));
  const live = items.filter((i) => existing.has(i.id));
  const errors = live.filter((i) => i.wrong).length;
  const out: FindErrorsProblem[] = [];
  if (live.length < FIND_ERRORS_MIN_ITEMS) out.push("FEW_ITEMS");
  if (errors === 0) out.push("NO_ERROR");
  else if (errors === live.length) out.push("NO_CORRECT");
  return out;
}

export interface FindErrorsActions {
  check: (selected: string[]) => Promise<FindErrorsResult>;
  reveal: () => Promise<FindErrorsReveal>;
}

/**
 * The check and reveal for a find-the-errors block: against the server for public content, or locally when
 * the content carries `items` (admin content — the builder try-it and the teacher preview; no request).
 * `itemIds` are the existing items in reading order (the public/preview `itemIds`).
 */
export function findErrorsActions(
  blockId: string,
  content: FindErrorsPublicContent,
  itemIds: string[],
): FindErrorsActions {
  const items = content.items;
  if (!items) {
    return {
      check: (selected) => checkFindErrors(blockId, selected),
      reveal: () => revealFindErrors(blockId),
    };
  }
  const existing = new Set(itemIds);
  const byId = new Map(items.map((i) => [i.id, i]));
  const errorIds = itemIds.filter((id) => byId.get(id)?.wrong);
  const corrections: Record<string, string> = {};
  for (const id of errorIds) {
    const c = byId.get(id)?.correction ?? "";
    if (c !== "") corrections[id] = c;
  }
  const extra = {
    ...(content.explanation ? { explanation: content.explanation } : {}),
    ...(Object.keys(corrections).length > 0 ? { corrections } : {}),
  };
  return {
    check: (selected) => {
      const valid =
        selected.length === errorIds.length &&
        new Set(selected).size === selected.length &&
        selected.every((id) => existing.has(id));
      if (!valid) return Promise.reject(new Error("invalid selection"));
      const results = selected.map((id) => byId.get(id)?.wrong === true);
      const right = results.length > 0 && results.every(Boolean);
      return Promise.resolve({
        correct: right,
        results,
        ...(right ? extra : {}),
      });
    },
    reveal: () => Promise.resolve({ errorIds, ...extra }),
  };
}
