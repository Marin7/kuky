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
import { swapSlots, type SortActions } from "@/lib/sortActivity";
import { SortItemContent } from "./SortItemContent";
import { useSlideScale } from "./SlideScaleContext";

/** What a learner has done in one sort activity. Client state only: a reload resets it. */
export type SortStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | { kind: "failed"; stale?: boolean }
  | { kind: "correct"; explanation?: string }
  | { kind: "revealed"; explanation?: string };

interface SortState {
  /** The slots these state values belong to; a different set starts the activity over. */
  slotKey: string;
  /** The item shown in each position (block ids), in position order. */
  arrangement: string[];
  /** The position picked and waiting for a second one to swap with. */
  selected: number | null;
  /** Right/wrong per position from the last check; a swapped position loses its mark. */
  marks: (boolean | null)[];
  status: SortStatus;
  /** Wrong checks so far; "Mostrar respuesta" appears after a few. */
  wrongTries: number;
}

const fresh = (slotIds: string[]): SortState => ({
  slotKey: slotIds.join(","),
  arrangement: slotIds,
  selected: null,
  marks: slotIds.map(() => null),
  status: { kind: "idle" },
  wrongTries: 0,
});

const isLocked = (s: SortState) =>
  s.status.kind === "correct" ||
  s.status.kind === "revealed" ||
  s.status.kind === "checking";

/** Drag data of a sort position. No `content`/`itemId`, so the drag-and-drop activity ignores it. */
interface SortDragData {
  sort: true;
  activityId: string;
  index: number;
}

const asSort = (d: unknown): SortDragData | null =>
  d && typeof d === "object" && (d as SortDragData).sort === true
    ? (d as SortDragData)
    : null;

export const sortDragId = (activityId: string, index: number) =>
  `sort:${activityId}:${index}`;

interface ContextValue {
  blocksById: Map<string, PageBlock>;
  slotsOf: (activityId: string) => string[];
  stateOf: (activityId: string) => SortState;
  register: (activityId: string, actions: SortActions) => void;
  select: (activityId: string, index: number) => void;
  clearSelection: (activityId: string) => void;
  /** Swaps the item at `index` with the one `delta` positions away. */
  move: (activityId: string, index: number, delta: -1 | 1) => void;
  /** The activities whose items show arrows. */
  arrowIds: Set<string>;
  check: (activityId: string) => Promise<void>;
  reveal: (activityId: string) => Promise<void>;
  /** The position being dragged, if any. */
  dragging: SortDragData | null;
}

const SortContext = createContext<ContextValue | null>(null);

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
 * Page-level state of the sort activities (spec 086). The items are ordinary button, text and image
 * blocks that stay in their places; the server shuffled which one is shown in each place, and the
 * learner swaps them. Each SORT block's `slotIds` (the items as first shown, in position order) is
 * read from `blocks`; the activity block registers its `check` / `reveal` (the server on the public
 * page, a local compare in the builder). Dragging uses the page's existing DndContext (that of the
 * drag-and-drop activity) through `useDndMonitor` — a second context would capture its items — unless
 * `standalone`, where it brings its own. Nothing is stored: a reload resets.
 */
export function SortProvider({
  blocks,
  standalone = false,
  children,
}: {
  blocks: PageBlock[];
  standalone?: boolean;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  if (standalone) {
    return (
      <DndContext sensors={sensors}>
        <SortHost blocks={blocks}>{children}</SortHost>
      </DndContext>
    );
  }
  return <SortHost blocks={blocks}>{children}</SortHost>;
}

function SortHost({
  blocks,
  children,
}: {
  blocks: PageBlock[];
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const blocksById = useMemo(() => indexBlocks(blocks), [blocks]);
  const slots = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const b of blocks) {
      if (b.type === "SORT") out[b.id] = b.content.slotIds ?? [];
    }
    return out;
  }, [blocks]);
  const arrowIds = useMemo(
    () =>
      new Set(
        blocks
          .filter((b) => b.type === "SORT" && b.content.arrows)
          .map((b) => b.id),
      ),
    [blocks],
  );
  const [states, setStates] = useState<Record<string, SortState>>({});
  const [dragging, setDragging] = useState<SortDragData | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const { inSlide, scale } = useSlideScale();
  const actions = useRef<Record<string, SortActions>>({});
  const statesRef = useRef(states);
  statesRef.current = states;
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  const current = useCallback((id: string): SortState => {
    const slotIds = slotsRef.current[id] ?? [];
    const s = statesRef.current[id];
    return s && s.slotKey === slotIds.join(",") ? s : fresh(slotIds);
  }, []);

  const patch = useCallback(
    (id: string, next: Partial<SortState>) => {
      const merged = { ...current(id), ...next };
      statesRef.current = { ...statesRef.current, [id]: merged };
      setStates(statesRef.current);
    },
    [current],
  );

  const swap = useCallback(
    (id: string, a: number, b: number) => {
      const s = current(id);
      if (isLocked(s) || a === b) return;
      const marks = [...s.marks];
      marks[a] = null;
      marks[b] = null;
      const idle = s.status.kind === "wrong" || s.status.kind === "failed";
      patch(id, {
        arrangement: swapSlots(s.arrangement, a, b),
        marks,
        selected: null,
        status: idle ? { kind: "idle" } : s.status,
      });
      setAnnouncement(t("pageBlocks.sortSwapped", { a: a + 1, b: b + 1 }));
    },
    [current, patch, t],
  );

  const select = useCallback(
    (id: string, index: number) => {
      const s = current(id);
      if (isLocked(s)) return;
      if (s.selected === null) {
        patch(id, { selected: index });
      } else if (s.selected === index) {
        patch(id, { selected: null });
      } else {
        swap(id, s.selected, index);
      }
    },
    [current, patch, swap],
  );

  const clearSelection = useCallback(
    (id: string) => {
      if (current(id).selected !== null) patch(id, { selected: null });
    },
    [current, patch],
  );

  const move = useCallback(
    (id: string, index: number, delta: -1 | 1) => {
      const to = index + delta;
      if (to >= 0 && to < current(id).arrangement.length) swap(id, index, to);
    },
    [current, swap],
  );

  const register = useCallback((id: string, a: SortActions) => {
    actions.current[id] = a;
  }, []);

  const check = useCallback(
    async (id: string) => {
      const a = actions.current[id];
      const s = current(id);
      if (!a || isLocked(s) || s.arrangement.length === 0) return;
      patch(id, { status: { kind: "checking" }, selected: null });
      try {
        const res = await a.check(s.arrangement);
        const marks = s.arrangement.map((_, i) => res.results[i] ?? false);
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
      patch(id, { status: { kind: "checking" }, selected: null });
      try {
        const res = await a.reveal();
        patch(id, {
          arrangement: res.order,
          marks: res.order.map(() => true),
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
      const from = asSort(active.data.current);
      if (from && !isLocked(current(from.activityId))) setDragging(from);
    },
    onDragEnd: ({ active, over }: DragEndEvent) => {
      setDragging(null);
      const from = asSort(active.data.current);
      const to = asSort(over?.data.current);
      if (from && to && from.activityId === to.activityId) {
        swap(from.activityId, from.index, to.index);
      }
    },
    onDragCancel: () => setDragging(null),
  });

  const value = useMemo<ContextValue>(
    () => ({
      blocksById,
      slotsOf: (id) => slots[id] ?? [],
      stateOf: (id) => {
        const slotIds = slots[id] ?? [];
        const s = states[id];
        return s && s.slotKey === slotIds.join(",") ? s : fresh(slotIds);
      },
      register,
      select,
      clearSelection,
      move,
      arrowIds,
      check,
      reveal,
      dragging,
    }),
    [
      blocksById,
      slots,
      states,
      register,
      select,
      clearSelection,
      move,
      arrowIds,
      check,
      reveal,
      dragging,
    ],
  );

  const draggedBlock = dragging
    ? blocksById.get(
        value.stateOf(dragging.activityId).arrangement[dragging.index] ?? "",
      )
    : undefined;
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
    <SortContext.Provider value={value}>
      {children}
      {dragging && <style>{"*{cursor:grabbing!important}"}</style>}
      {/* Spec 085: inside a slide a `fixed` overlay would be placed against the scaled ancestor, so
        there it is portaled to <body> and scaled to the slide's size (as the drag-and-drop activity does). */}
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
    </SortContext.Provider>
  );
}

export function useHasSortProvider(): boolean {
  return useContext(SortContext) !== null;
}

/** The state and actions of one sort activity; null outside a provider. */
export function useSort(activityId: string) {
  const ctx = useContext(SortContext);
  if (!ctx) return null;
  const state = ctx.stateOf(activityId);
  return {
    state,
    locked: isLocked(state),
    blocksById: ctx.blocksById,
    register: ctx.register,
    check: () => ctx.check(activityId),
    reveal: () => ctx.reveal(activityId),
  };
}

/** One position of a sort activity: the place of `slotBlockId` (the item first shown there). */
export function useSortSlot(activityId: string, slotBlockId: string) {
  const ctx = useContext(SortContext);
  if (!ctx) return null;
  const index = ctx.slotsOf(activityId).indexOf(slotBlockId);
  if (index < 0) return null;
  const state = ctx.stateOf(activityId);
  const shown = ctx.blocksById.get(state.arrangement[index] ?? "");
  if (!shown) return null;
  return {
    index,
    total: state.arrangement.length,
    block: shown,
    selected: state.selected === index,
    mark: state.marks[index] ?? null,
    locked: isLocked(state),
    dragging:
      ctx.dragging?.activityId === activityId && ctx.dragging.index === index,
    dragData: { sort: true, activityId, index } satisfies SortDragData,
    toggle: () => ctx.select(activityId, index),
    clear: () => ctx.clearSelection(activityId),
    arrows: ctx.arrowIds.has(activityId),
    move: (delta: -1 | 1) => ctx.move(activityId, index, delta),
  };
}
