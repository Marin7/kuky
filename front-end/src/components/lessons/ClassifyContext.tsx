import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDndMonitor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { isActivityGone, type PageBlock } from "@/lib/pageBlocks";
import {
  classifyCategoryName,
  placeItem,
  unplaceItem,
  type ClassifyActions,
  type ClassifyPlacement,
} from "@/lib/classifyActivity";
import { sortItemLabel } from "@/lib/sortActivity";
import { SortItemContent } from "./SortItemContent";
import { useSlideScale } from "./SlideScaleContext";

/** What a learner has done in one classify activity. Client state only: a reload resets it. */
export type ClassifyStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | { kind: "failed"; stale?: boolean }
  | { kind: "correct"; explanation?: string }
  | { kind: "revealed"; explanation?: string };

interface ClassifyState {
  /** The items these values belong to; a different set starts the activity over. */
  itemKey: string;
  /** Item id → the category it is placed in (null = still in its own place). */
  placement: ClassifyPlacement;
  /** The item picked and waiting for a category. */
  selected: string | null;
  /** Right/wrong per item from the last check; a moved item loses its mark. */
  marks: Record<string, boolean | null>;
  status: ClassifyStatus;
  /** Wrong checks so far; "Mostrar respuesta" appears after a few. */
  wrongTries: number;
}

const fresh = (itemIds: string[]): ClassifyState => ({
  itemKey: itemIds.join(","),
  placement: Object.fromEntries(itemIds.map((id) => [id, null])),
  selected: null,
  marks: {},
  status: { kind: "idle" },
  wrongTries: 0,
});

const isLocked = (s: ClassifyState) =>
  s.status.kind === "correct" ||
  s.status.kind === "revealed" ||
  s.status.kind === "checking";

/**
 * Drag data of a classify item, a category frame or an item's empty home. No `content`/`itemId`/`sort`,
 * so the drag-and-drop and sort activities sharing the DndContext ignore it.
 */
export type ClassifyDragData =
  | { classify: "item"; activityId: string; blockId: string }
  | { classify: "category"; activityId: string; categoryId: string }
  | { classify: "home"; activityId: string; blockId: string };

const asClassify = (d: unknown): ClassifyDragData | null =>
  d && typeof d === "object" && "classify" in d
    ? (d as ClassifyDragData)
    : null;

interface ActivityInfo {
  itemIds: string[];
  categoryIds: string[];
}

interface ContextValue {
  blocksById: Map<string, PageBlock>;
  infoOf: (activityId: string) => ActivityInfo;
  stateOf: (activityId: string) => ClassifyState;
  nameOf: (activityId: string, categoryId: string) => string;
  register: (activityId: string, actions: ClassifyActions) => void;
  selectItem: (activityId: string, blockId: string) => void;
  activateCategory: (activityId: string, categoryId: string) => void;
  returnItem: (activityId: string, blockId: string) => void;
  clearSelection: (activityId: string) => void;
  check: (activityId: string) => Promise<void>;
  reveal: (activityId: string) => Promise<void>;
  dragging: { activityId: string; blockId: string } | null;
}

const ClassifyContext = createContext<ContextValue | null>(null);

/** Every block of the page (top level and group children) by id. */
function indexBlocks(blocks: PageBlock[]): Map<string, PageBlock> {
  const map = new Map<string, PageBlock>();
  for (const b of blocks) {
    map.set(b.id, b);
    if (b.type === "GROUP") b.children.forEach((c) => map.set(c.id, c));
  }
  return map;
}

/**
 * Page-level state of the classify activities (spec 087). The items are ordinary button, text and image
 * blocks in their own places; the categories are groups of the page. A learner drags an item (or selects
 * it, then a category) into a category frame, where it then sits; dropping it back on its faded home, or
 * activating it there, returns it. Each CLASSIFY block's `itemIds` / `categoryIds` are read from `blocks`;
 * the activity block registers its `check` / `reveal`. Dragging uses the page's existing DndContext through
 * `useDndMonitor` unless `standalone` (the builder try-it), which brings its own. Nothing is stored.
 */
export function ClassifyProvider({
  blocks,
  standalone = false,
  categoryNames,
  children,
}: {
  blocks: PageBlock[];
  standalone?: boolean;
  /** Category names when the categories are not page groups (the builder try-it). */
  categoryNames?: Record<string, string>;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const host = (
    <ClassifyHost blocks={blocks} categoryNames={categoryNames}>
      {children}
    </ClassifyHost>
  );
  return standalone ? <DndContext sensors={sensors}>{host}</DndContext> : host;
}

function ClassifyHost({
  blocks,
  categoryNames,
  children,
}: {
  blocks: PageBlock[];
  categoryNames?: Record<string, string>;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const blocksById = useMemo(() => indexBlocks(blocks), [blocks]);
  const infos = useMemo(() => {
    const out: Record<string, ActivityInfo> = {};
    for (const b of blocks) {
      if (b.type === "CLASSIFY") {
        out[b.id] = {
          itemIds: b.content.itemIds ?? [],
          categoryIds: b.content.categoryIds ?? [],
        };
      }
    }
    return out;
  }, [blocks]);
  const [states, setStates] = useState<Record<string, ClassifyState>>({});
  const [dragging, setDragging] = useState<ContextValue["dragging"]>(null);
  const [announcement, setAnnouncement] = useState("");
  const { inSlide, scale } = useSlideScale();
  const actions = useRef<Record<string, ClassifyActions>>({});
  const statesRef = useRef(states);
  statesRef.current = states;
  const infosRef = useRef(infos);
  infosRef.current = infos;

  const current = useCallback((id: string): ClassifyState => {
    const itemIds = infosRef.current[id]?.itemIds ?? [];
    const s = statesRef.current[id];
    return s && s.itemKey === itemIds.join(",") ? s : fresh(itemIds);
  }, []);

  const patch = useCallback(
    (id: string, next: Partial<ClassifyState>) => {
      const merged = { ...current(id), ...next };
      statesRef.current = { ...statesRef.current, [id]: merged };
      setStates(statesRef.current);
    },
    [current],
  );

  const nameOf = useCallback(
    (activityId: string, categoryId: string): string => {
      if (categoryNames?.[categoryId]) return categoryNames[categoryId];
      const index =
        infosRef.current[activityId]?.categoryIds.indexOf(categoryId);
      const group = blocksById.get(categoryId);
      return classifyCategoryName(
        group?.type === "GROUP" ? group : undefined,
        Math.max(index ?? 0, 0),
        (n) => t("pageBlocks.classifyCategoryDefault", { n }),
      );
    },
    [blocksById, categoryNames, t],
  );

  const itemName = useCallback(
    (blockId: string, activityId: string): string => {
      const b = blocksById.get(blockId);
      const label = b ? sortItemLabel(b) : "";
      if (label) return label;
      const n =
        (infosRef.current[activityId]?.itemIds.indexOf(blockId) ?? 0) + 1;
      return t("pageBlocks.classifyItemDefault", { n });
    },
    [blocksById, t],
  );

  /** Moves a placed or unplaced item; clears its mark and a wrong/failed status. */
  const move = useCallback(
    (id: string, blockId: string, categoryId: string | null) => {
      const s = current(id);
      if (isLocked(s)) return;
      const idle = s.status.kind === "wrong" || s.status.kind === "failed";
      const placement =
        categoryId === null
          ? unplaceItem(s.placement, blockId)
          : placeItem(s.placement, blockId, categoryId);
      patch(id, {
        placement,
        marks: { ...s.marks, [blockId]: null },
        selected: null,
        status: idle ? { kind: "idle" } : s.status,
      });
      if (categoryId === null) {
        setAnnouncement(
          t("pageBlocks.classifyReturned", { item: itemName(blockId, id) }),
        );
      } else {
        const count = Object.values(placement).filter(
          (c) => c === categoryId,
        ).length;
        setAnnouncement(
          t("pageBlocks.classifyPlaced", {
            item: itemName(blockId, id),
            category: nameOf(id, categoryId),
            count,
          }),
        );
      }
    },
    [current, patch, t, itemName, nameOf],
  );

  const selectItem = useCallback(
    (id: string, blockId: string) => {
      const s = current(id);
      if (isLocked(s)) return;
      patch(id, { selected: s.selected === blockId ? null : blockId });
    },
    [current, patch],
  );

  const activateCategory = useCallback(
    (id: string, categoryId: string) => {
      const s = current(id);
      if (s.selected !== null) move(id, s.selected, categoryId);
    },
    [current, move],
  );

  const returnItem = useCallback(
    (id: string, blockId: string) => move(id, blockId, null),
    [move],
  );

  const clearSelection = useCallback(
    (id: string) => {
      if (current(id).selected !== null) patch(id, { selected: null });
    },
    [current, patch],
  );

  const register = useCallback((id: string, a: ClassifyActions) => {
    actions.current[id] = a;
  }, []);

  const check = useCallback(
    async (id: string) => {
      const a = actions.current[id];
      const s = current(id);
      const itemIds = infosRef.current[id]?.itemIds ?? [];
      const assignments = itemIds.map((i) => s.placement[i] ?? null);
      if (
        !a ||
        isLocked(s) ||
        itemIds.length === 0 ||
        assignments.some((c) => c === null)
      )
        return;
      patch(id, { status: { kind: "checking" }, selected: null });
      try {
        const res = await a.check(assignments as string[]);
        const marks = Object.fromEntries(
          itemIds.map((i, n) => [i, res.results[n] ?? false]),
        );
        patch(
          id,
          res.correct
            ? {
                marks,
                status: { kind: "correct", explanation: res.explanation },
              }
            : {
                marks,
                status: { kind: "wrong" },
                wrongTries: current(id).wrongTries + 1,
              },
        );
      } catch (e) {
        patch(id, { status: { kind: "failed", stale: isActivityGone(e) } });
      }
    },
    [current, patch],
  );

  const reveal = useCallback(
    async (id: string) => {
      const a = actions.current[id];
      const s = current(id);
      if (!a || isLocked(s)) return;
      const itemIds = infosRef.current[id]?.itemIds ?? [];
      patch(id, { status: { kind: "checking" }, selected: null });
      try {
        const res = await a.reveal();
        patch(id, {
          placement: Object.fromEntries(
            itemIds.map((i, n) => [i, res.assignments[n] ?? null]),
          ),
          marks: Object.fromEntries(itemIds.map((i) => [i, true])),
          status: { kind: "revealed", explanation: res.explanation },
        });
      } catch (e) {
        patch(id, { status: { kind: "failed", stale: isActivityGone(e) } });
      }
    },
    [current, patch],
  );

  useDndMonitor({
    onDragStart: ({ active }: DragStartEvent) => {
      const from = asClassify(active.data.current);
      if (from?.classify === "item" && !isLocked(current(from.activityId))) {
        setDragging({ activityId: from.activityId, blockId: from.blockId });
      }
    },
    onDragEnd: ({ active, over }: DragEndEvent) => {
      setDragging(null);
      const from = asClassify(active.data.current);
      const to = asClassify(over?.data.current);
      if (!from || from.classify !== "item" || !to) return;
      if (to.activityId !== from.activityId) return;
      if (to.classify === "category") {
        move(from.activityId, from.blockId, to.categoryId);
      } else if (to.classify === "home" && to.blockId === from.blockId) {
        move(from.activityId, from.blockId, null);
      }
    },
    onDragCancel: () => setDragging(null),
  });

  const value = useMemo<ContextValue>(
    () => ({
      blocksById,
      infoOf: (id) => infos[id] ?? { itemIds: [], categoryIds: [] },
      stateOf: (id) => {
        const itemIds = infos[id]?.itemIds ?? [];
        const s = states[id];
        return s && s.itemKey === itemIds.join(",") ? s : fresh(itemIds);
      },
      nameOf,
      register,
      selectItem,
      activateCategory,
      returnItem,
      clearSelection,
      check,
      reveal,
      dragging,
    }),
    [
      blocksById,
      infos,
      states,
      nameOf,
      register,
      selectItem,
      activateCategory,
      returnItem,
      clearSelection,
      check,
      reveal,
      dragging,
    ],
  );

  const draggedBlock = dragging ? blocksById.get(dragging.blockId) : undefined;
  const overlay = draggedBlock ? (
    <div
      className="cursor-grabbing rounded-lg bg-background/90 p-2 shadow-lg ring-2 ring-primary"
      style={
        inSlide
          ? { transform: `scale(${scale})`, transformOrigin: "top left" }
          : undefined
      }
    >
      <SortItemContent block={draggedBlock} />
    </div>
  ) : null;

  return (
    <ClassifyContext.Provider value={value}>
      {children}
      {dragging && <style>{"*{cursor:grabbing!important}"}</style>}
      {/* Inside a slide a `fixed` overlay would be placed against the scaled ancestor, so there it is
        portaled to <body> and scaled to the slide's size (as the sort activity does). */}
      {inSlide && typeof document !== "undefined" ? (
        createPortal(
          <DragOverlay dropAnimation={null}>{overlay}</DragOverlay>,
          document.body,
        )
      ) : (
        <DragOverlay dropAnimation={null}>{overlay}</DragOverlay>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </ClassifyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHasClassifyProvider(): boolean {
  return useContext(ClassifyContext) !== null;
}

/** The state and actions of one classify activity; null outside a provider. */
// eslint-disable-next-line react-refresh/only-export-components
export function useClassify(activityId: string) {
  const ctx = useContext(ClassifyContext);
  if (!ctx) return null;
  const state = ctx.stateOf(activityId);
  const info = ctx.infoOf(activityId);
  return {
    state,
    info,
    locked: isLocked(state),
    allPlaced:
      info.itemIds.length > 0 &&
      info.itemIds.every((i) => (state.placement[i] ?? null) !== null),
    register: ctx.register,
    check: () => ctx.check(activityId),
    reveal: () => ctx.reveal(activityId),
  };
}

/** One item of a classify activity, wherever it is shown (its home or a category frame). */
// eslint-disable-next-line react-refresh/only-export-components
export function useClassifyItem(activityId: string, blockId: string) {
  const ctx = useContext(ClassifyContext);
  if (!ctx) return null;
  const info = ctx.infoOf(activityId);
  const index = info.itemIds.indexOf(blockId);
  const block = ctx.blocksById.get(blockId);
  if (index < 0 || !block) return null;
  const state = ctx.stateOf(activityId);
  return {
    index,
    block,
    categoryId: state.placement[blockId] ?? null,
    selected: state.selected === blockId,
    mark: state.marks[blockId] ?? null,
    locked: isLocked(state),
    dragging:
      ctx.dragging?.activityId === activityId &&
      ctx.dragging.blockId === blockId,
    itemData: { classify: "item", activityId, blockId } as ClassifyDragData,
    homeData: { classify: "home", activityId, blockId } as ClassifyDragData,
    toggle: () => ctx.selectItem(activityId, blockId),
    giveBack: () => ctx.returnItem(activityId, blockId),
    clear: () => ctx.clearSelection(activityId),
  };
}

/** One category of a classify activity: its name and the items placed there, in item order. */
// eslint-disable-next-line react-refresh/only-export-components
export function useClassifyCategory(activityId: string, categoryId: string) {
  const ctx = useContext(ClassifyContext);
  if (!ctx) return null;
  const info = ctx.infoOf(activityId);
  const index = info.categoryIds.indexOf(categoryId);
  if (index < 0) return null;
  const state = ctx.stateOf(activityId);
  return {
    index,
    name: ctx.nameOf(activityId, categoryId),
    placed: info.itemIds.filter((i) => state.placement[i] === categoryId),
    armed: state.selected !== null || ctx.dragging?.activityId === activityId,
    locked: isLocked(state),
    data: { classify: "category", activityId, categoryId } as ClassifyDragData,
    activate: () => ctx.activateCategory(activityId, categoryId),
    clear: () => ctx.clearSelection(activityId),
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export const classifyItemDragId = (activityId: string, blockId: string) =>
  `classify:${activityId}:${blockId}`;
// eslint-disable-next-line react-refresh/only-export-components
export const classifyHomeDragId = (activityId: string, blockId: string) =>
  `classify-home:${activityId}:${blockId}`;
// eslint-disable-next-line react-refresh/only-export-components
export const classifyCategoryDragId = (
  activityId: string,
  categoryId: string,
) => `classify-category:${activityId}:${categoryId}`;
