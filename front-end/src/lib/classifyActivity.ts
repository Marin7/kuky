// Classify activity (spec 087) — pure helpers shared by the learner page, the builder try-it and the teacher
// preview. `classifyProblems` mirrors the server's ClassifyContent.problems — keep them identical. Item identity
// ("identical items") uses `sortItemKey`, the same key as the sort activity.
import {
  CLASSIFY_ITEM_TYPES,
  CLASSIFY_MIN_CATEGORIES,
  CLASSIFY_MIN_ITEMS,
  checkClassify,
  revealClassify,
  type ClassifyPublicContent,
  type ClassifyResult,
  type ClassifyReveal,
  type GroupBlock,
  type PageBlock,
} from "@/lib/pageBlocks";
import { plainText, sortItemKey } from "@/lib/sortActivity";

/** Why a classify activity is not playable yet (the server's ClassifyContent.Problem). */
export type ClassifyProblem =
  | "FEW_CATEGORIES"
  | "FEW_ITEMS"
  | "UNASSIGNED_ITEM"
  | "EMPTY_CATEGORY"
  | "ITEM_IN_CATEGORY"
  | "IDENTICAL_ACROSS_CATEGORIES";

/** A block of the page with the group it sits in (null at the top level), in page reading order. */
export interface PlacedBlock {
  block: PageBlock;
  parentId: string | null;
}

/** Every block of the page in reading order: top-level blocks, each group's children right after it. */
export function flattenBlocks(blocks: PageBlock[]): PlacedBlock[] {
  return blocks.flatMap((b) =>
    b.type === "GROUP"
      ? [
          { block: b as PageBlock, parentId: null },
          ...b.children.map((c) => ({
            block: c as PageBlock,
            parentId: b.id,
          })),
        ]
      : [{ block: b, parentId: null }],
  );
}

const isItemType = (b: PageBlock) =>
  (CLASSIFY_ITEM_TYPES as readonly string[]).includes(b.type);

/**
 * A category's name for learners and screen readers: the plain text of the group's first TEXT or BUTTON
 * child, or `fallback(n)` ("Categoría N", N = 1-based position among the activity's categories).
 */
export function classifyCategoryName(
  group: Pick<GroupBlock, "children"> | undefined,
  index: number,
  fallback: (n: number) => string,
): string {
  const first = group?.children.find(
    (c) => c.type === "TEXT" || c.type === "BUTTON",
  );
  const name =
    first?.type === "TEXT"
      ? plainText(first.content)
      : first?.type === "BUTTON"
        ? first.content.label.trim()
        : "";
  return name !== "" ? name : fallback(index + 1);
}

/** The linked categories that still exist as groups of the page, in display order. */
export function existingCategories(
  categoryIds: string[],
  placed: PlacedBlock[],
): string[] {
  const groups = new Set(
    placed.filter((p) => p.block.type === "GROUP").map((p) => p.block.id),
  );
  return categoryIds.filter((id) => groups.has(id));
}

/** The linked items that still exist with an allowed type, in page reading order. */
export function itemOrder(itemIds: string[], placed: PlacedBlock[]): string[] {
  const mine = new Set(itemIds);
  return placed
    .filter((p) => mine.has(p.block.id) && isItemType(p.block))
    .map((p) => p.block.id);
}

/** Everything that keeps the activity from being playable; empty when it is playable. */
export function classifyProblems(
  content: {
    categoryIds: string[];
    items: { id: string; categoryId: string | null }[];
  },
  placed: PlacedBlock[],
): ClassifyProblem[] {
  const out = new Set<ClassifyProblem>();
  const byId = new Map(placed.map((p) => [p.block.id, p]));
  const categories = existingCategories(content.categoryIds, placed);
  const items = content.items.filter((i) => {
    const p = byId.get(i.id);
    return p !== undefined && isItemType(p.block);
  });
  if (categories.length < CLASSIFY_MIN_CATEGORIES) out.add("FEW_CATEGORIES");
  if (items.length < CLASSIFY_MIN_ITEMS) out.add("FEW_ITEMS");
  const used = new Set<string>();
  const categoryOfKey = new Map<string, string>();
  for (const item of items) {
    const p = byId.get(item.id) as PlacedBlock;
    if (item.categoryId === null || !categories.includes(item.categoryId)) {
      out.add("UNASSIGNED_ITEM");
    } else {
      used.add(item.categoryId);
      const key = sortItemKey(p.block);
      const other = categoryOfKey.get(key);
      if (other === undefined) categoryOfKey.set(key, item.categoryId);
      else if (other !== item.categoryId)
        out.add("IDENTICAL_ACROSS_CATEGORIES");
    }
    if (p.parentId !== null && categories.includes(p.parentId)) {
      out.add("ITEM_IN_CATEGORY");
    }
  }
  if (categories.some((c) => !used.has(c))) out.add("EMPTY_CATEGORY");
  const order: ClassifyProblem[] = [
    "FEW_CATEGORIES",
    "FEW_ITEMS",
    "UNASSIGNED_ITEM",
    "EMPTY_CATEGORY",
    "ITEM_IN_CATEGORY",
    "IDENTICAL_ACROSS_CATEGORIES",
  ];
  return order.filter((p) => out.has(p));
}

/** Item id → the category it is placed in (null = still in its own place). */
export type ClassifyPlacement = Record<string, string | null>;

export const placeItem = (
  placement: ClassifyPlacement,
  itemId: string,
  categoryId: string,
): ClassifyPlacement => ({ ...placement, [itemId]: categoryId });

export const unplaceItem = (
  placement: ClassifyPlacement,
  itemId: string,
): ClassifyPlacement => ({ ...placement, [itemId]: null });

export interface ClassifyActions {
  check: (assignments: string[]) => Promise<ClassifyResult>;
  reveal: () => Promise<ClassifyReveal>;
}

/**
 * The check and reveal for a classify block: against the server for public content, or locally when the
 * content carries `items` (admin content — the builder try-it and the teacher preview; no request).
 * `itemIds` is the order of the assignments (the public/preview `itemIds`).
 */
export function classifyActions(
  blockId: string,
  content: ClassifyPublicContent,
  itemIds: string[],
): ClassifyActions {
  const items = content.items;
  if (!items) {
    return {
      check: (assignments) => checkClassify(blockId, assignments),
      reveal: () => revealClassify(blockId),
    };
  }
  const correct = new Map(items.map((i) => [i.id, i.categoryId]));
  const explanation = content.explanation ?? "";
  const withExplanation = explanation ? { explanation } : {};
  return {
    check: (assignments) => {
      const results = itemIds.map(
        (id, i) =>
          assignments[i] !== undefined && assignments[i] === correct.get(id),
      );
      const right = results.length > 0 && results.every(Boolean);
      return Promise.resolve({
        correct: right,
        results,
        ...(right ? withExplanation : {}),
      });
    },
    reveal: () =>
      Promise.resolve({
        assignments: itemIds.map((id) => correct.get(id) ?? ""),
        ...withExplanation,
      }),
  };
}
