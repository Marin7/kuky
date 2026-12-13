import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isActivityGone, type PageBlock } from "@/lib/pageBlocks";
import { toggleMark, type FindErrorsActions } from "@/lib/findErrorsActivity";

/** What a learner has done in one find-the-errors activity. Client state only: a reload resets it. */
export type FindErrorsStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | { kind: "failed"; stale?: boolean }
  | { kind: "correct"; explanation?: string }
  | { kind: "revealed"; explanation?: string };

interface FindErrorsState {
  /** The items these values belong to; a different set starts the activity over. */
  itemKey: string;
  /** The blocks marked as errors, in the order they were marked; at most `errorCount`. */
  marked: string[];
  /** Right/wrong per marked block from the last check; a changed mark loses its result. */
  results: Record<string, boolean | null>;
  /** Error block id → correction, once solved or revealed. */
  corrections: Record<string, string>;
  status: FindErrorsStatus;
  /** Wrong checks so far; "Mostrar respuesta" appears after a few. */
  wrongTries: number;
  /** Set when a block could not be marked because the limit was reached. */
  capped: boolean;
}

const fresh = (itemIds: string[]): FindErrorsState => ({
  itemKey: itemIds.join(","),
  marked: [],
  results: {},
  corrections: {},
  status: { kind: "idle" },
  wrongTries: 0,
  capped: false,
});

const isLocked = (s: FindErrorsState) =>
  s.status.kind === "correct" ||
  s.status.kind === "revealed" ||
  s.status.kind === "checking";

interface ActivityInfo {
  itemIds: string[];
  errorCount: number;
}

interface ContextValue {
  infoOf: (activityId: string) => ActivityInfo;
  stateOf: (activityId: string) => FindErrorsState;
  register: (activityId: string, actions: FindErrorsActions) => void;
  toggle: (activityId: string, blockId: string) => void;
  check: (activityId: string) => Promise<void>;
  reveal: (activityId: string) => Promise<void>;
}

const FindErrorsContext = createContext<ContextValue | null>(null);

/**
 * Page-level state of the find-the-errors activities (spec 089). The items are ordinary button, text and
 * image blocks in their own places; a learner activates one to mark it as an error (again to unmark), up to
 * as many as there are errors. Each FIND_ERRORS block's `itemIds` / `errorCount` are read from `blocks`; the
 * activity block registers its `check` / `reveal`. Nothing is stored.
 */
export function FindErrorsProvider({
  blocks,
  children,
}: {
  blocks: PageBlock[];
  children: ReactNode;
}) {
  const infos = useMemo(() => {
    const out: Record<string, ActivityInfo> = {};
    for (const b of blocks) {
      if (b.type === "FIND_ERRORS") {
        out[b.id] = {
          itemIds: b.content.itemIds ?? [],
          errorCount: b.content.errorCount ?? 0,
        };
      }
    }
    return out;
  }, [blocks]);
  const [states, setStates] = useState<Record<string, FindErrorsState>>({});
  const actions = useRef<Record<string, FindErrorsActions>>({});
  const statesRef = useRef(states);
  statesRef.current = states;
  const infosRef = useRef(infos);
  infosRef.current = infos;

  const current = useCallback((id: string): FindErrorsState => {
    const itemIds = infosRef.current[id]?.itemIds ?? [];
    const s = statesRef.current[id];
    return s && s.itemKey === itemIds.join(",") ? s : fresh(itemIds);
  }, []);

  const patch = useCallback(
    (id: string, next: Partial<FindErrorsState>) => {
      const merged = { ...current(id), ...next };
      statesRef.current = { ...statesRef.current, [id]: merged };
      setStates(statesRef.current);
    },
    [current],
  );

  const toggle = useCallback(
    (id: string, blockId: string) => {
      const s = current(id);
      if (isLocked(s)) return;
      const errorCount = infosRef.current[id]?.errorCount ?? 0;
      const next = toggleMark(s.marked, blockId, errorCount);
      if (next.capped) {
        patch(id, { capped: true });
        return;
      }
      const idle = s.status.kind === "wrong" || s.status.kind === "failed";
      patch(id, {
        marked: next.marked,
        results: { ...s.results, [blockId]: null },
        status: idle ? { kind: "idle" } : s.status,
        capped: false,
      });
    },
    [current, patch],
  );

  const register = useCallback((id: string, a: FindErrorsActions) => {
    actions.current[id] = a;
  }, []);

  const check = useCallback(
    async (id: string) => {
      const a = actions.current[id];
      const s = current(id);
      const errorCount = infosRef.current[id]?.errorCount ?? 0;
      if (!a || isLocked(s) || errorCount === 0) return;
      if (s.marked.length !== errorCount) return;
      const selected = s.marked;
      patch(id, { status: { kind: "checking" }, capped: false });
      try {
        const res = await a.check(selected);
        const results = Object.fromEntries(
          selected.map((b, n) => [b, res.results[n] ?? false]),
        );
        patch(
          id,
          res.correct
            ? {
                results,
                corrections: res.corrections ?? {},
                status: { kind: "correct", explanation: res.explanation },
              }
            : {
                results,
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
      patch(id, { status: { kind: "checking" }, capped: false });
      try {
        const res = await a.reveal();
        // Only the errors stay marked: a correct block the learner had marked is unmarked.
        patch(id, {
          marked: res.errorIds,
          results: Object.fromEntries(res.errorIds.map((b) => [b, true])),
          corrections: res.corrections ?? {},
          status: { kind: "revealed", explanation: res.explanation },
        });
      } catch (e) {
        patch(id, { status: { kind: "failed", stale: isActivityGone(e) } });
      }
    },
    [current, patch],
  );

  const value = useMemo<ContextValue>(
    () => ({
      infoOf: (id) => infos[id] ?? { itemIds: [], errorCount: 0 },
      stateOf: (id) => {
        const itemIds = infos[id]?.itemIds ?? [];
        const s = states[id];
        return s && s.itemKey === itemIds.join(",") ? s : fresh(itemIds);
      },
      register,
      toggle,
      check,
      reveal,
    }),
    [infos, states, register, toggle, check, reveal],
  );

  return (
    <FindErrorsContext.Provider value={value}>
      {children}
    </FindErrorsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHasFindErrorsProvider(): boolean {
  return useContext(FindErrorsContext) !== null;
}

/** The state and actions of one find-the-errors activity; null outside a provider. */
// eslint-disable-next-line react-refresh/only-export-components
export function useFindErrors(activityId: string) {
  const ctx = useContext(FindErrorsContext);
  if (!ctx) return null;
  const state = ctx.stateOf(activityId);
  const info = ctx.infoOf(activityId);
  return {
    state,
    info,
    locked: isLocked(state),
    ready: info.errorCount > 0 && state.marked.length === info.errorCount,
    register: ctx.register,
    check: () => ctx.check(activityId),
    reveal: () => ctx.reveal(activityId),
  };
}

/** One item of a find-the-errors activity. Null when the block is not (or no longer) one of its items. */
// eslint-disable-next-line react-refresh/only-export-components
export function useFindErrorsItem(activityId: string, blockId: string) {
  const ctx = useContext(FindErrorsContext);
  if (!ctx) return null;
  const info = ctx.infoOf(activityId);
  const index = info.itemIds.indexOf(blockId);
  if (index < 0) return null;
  const state = ctx.stateOf(activityId);
  const solved =
    state.status.kind === "correct" || state.status.kind === "revealed";
  return {
    index,
    marked: state.marked.includes(blockId),
    result: state.results[blockId] ?? null,
    correction: solved ? (state.corrections[blockId] ?? null) : null,
    locked: isLocked(state),
    toggle: () => ctx.toggle(activityId, blockId),
  };
}
