import type { ExplanationTranslations } from "@/lib/translations";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  isActivityGone,
  type MatchingResult,
  type MatchingReveal,
} from "@/lib/pageBlocks";

export type MatchingSide = "LEFT" | "RIGHT";

/** What a visitor has done in one matching activity. Client state only: a reload resets it. */
export type MatchingStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | { kind: "failed"; stale?: boolean }
  | {
      kind: "correct";
      explanation?: string;
      explanationTranslations?: ExplanationTranslations;
    }
  | {
      kind: "revealed";
      explanation?: string;
      explanationTranslations?: ExplanationTranslations;
    };

interface MatchingState {
  /** The item picked and waiting for one of the other side. */
  selected: { id: string; side: MatchingSide } | null;
  /** Right item id by left item id. */
  pairs: Record<string, string>;
  /** Right/wrong by left item id from the last check; a changed pair is cleared. */
  marks: Record<string, boolean>;
  status: MatchingStatus;
  /** Wrong checks so far; "Mostrar respuesta" appears after a few. */
  wrongTries: number;
}

const FRESH: MatchingState = {
  selected: null,
  pairs: {},
  marks: {},
  status: { kind: "idle" },
  wrongTries: 0,
};

interface Actions {
  /** The linked items in check order. */
  leftIds: string[];
  rightIds: string[];
  check: (pairs: (string | null)[]) => Promise<MatchingResult>;
  reveal: () => Promise<MatchingReveal>;
}

interface ContextValue {
  states: Record<string, MatchingState>;
  register: (activityId: string, actions: Actions) => void;
  actionsOf: (activityId: string) => Actions | undefined;
  select: (activityId: string, blockId: string, side: MatchingSide) => void;
  clearSelection: (activityId: string) => void;
  check: (activityId: string) => Promise<void>;
  reveal: (activityId: string) => Promise<void>;
}

const MatchingContext = createContext<ContextValue | null>(null);

const isLocked = (s: MatchingState) =>
  s.status.kind === "correct" ||
  s.status.kind === "revealed" ||
  s.status.kind === "checking";

/**
 * Page-level state of the matching activities: the items are ordinary buttons, text and image blocks
 * anywhere on the page, so the selection, the pairs, the marks and the feedback live here, keyed by
 * activity id. Each activity block registers its item order and its `check` / `reveal` (the server on
 * the public page, a local compare in the builder). Nothing is stored: a reload resets.
 */
export function MatchingProvider({ children }: { children: ReactNode }) {
  const [states, setStates] = useState<Record<string, MatchingState>>({});
  const statesRef = useRef(states);
  statesRef.current = states;
  const actions = useRef<Record<string, Actions>>({});

  const patch = useCallback((id: string, next: Partial<MatchingState>) => {
    setStates((all) => {
      const merged = { ...(all[id] ?? FRESH), ...next };
      statesRef.current = { ...all, [id]: merged };
      return statesRef.current;
    });
  }, []);

  const register = useCallback((id: string, a: Actions) => {
    actions.current[id] = a;
  }, []);
  const actionsOf = useCallback((id: string) => actions.current[id], []);

  const select = useCallback(
    (id: string, blockId: string, side: MatchingSide) => {
      const s = statesRef.current[id] ?? FRESH;
      if (isLocked(s)) return;
      const leftOf = (right: string) =>
        Object.keys(s.pairs).find((l) => s.pairs[l] === right);
      const pairedWith = side === "LEFT" ? s.pairs[blockId] : leftOf(blockId);
      const idle = s.status.kind === "wrong" || s.status.kind === "failed";
      const next = { status: idle ? ({ kind: "idle" } as const) : s.status };
      const sel = s.selected;

      // Pairing: an item of the other side is already waiting.
      if (sel && sel.side !== side) {
        const left = side === "LEFT" ? blockId : sel.id;
        const right = side === "LEFT" ? sel.id : blockId;
        const pairs = { ...s.pairs };
        // Strictly one-to-one: a new pair replaces the old pair of either item.
        const marks = { ...s.marks };
        const oldLeftOfRight = leftOf(right);
        if (oldLeftOfRight !== undefined) {
          delete pairs[oldLeftOfRight];
          delete marks[oldLeftOfRight];
        }
        pairs[left] = right;
        delete marks[left];
        patch(id, { ...next, pairs, marks, selected: null });
        return;
      }
      // No selection waiting: a paired item is unpaired by activating it.
      if (pairedWith !== undefined && !sel) {
        const left = side === "LEFT" ? blockId : (leftOf(blockId) as string);
        const { [left]: _p, ...pairs } = s.pairs;
        const { [left]: _m, ...marks } = s.marks;
        void _p;
        void _m;
        patch(id, { ...next, pairs, marks, selected: null });
        return;
      }
      // Pick (or drop) the selection on this side.
      patch(id, {
        selected: sel && sel.id === blockId ? null : { id: blockId, side },
      });
    },
    [patch],
  );

  const clearSelection = useCallback(
    (id: string) => {
      if ((statesRef.current[id] ?? FRESH).selected) {
        patch(id, { selected: null });
      }
    },
    [patch],
  );

  const check = useCallback(
    async (id: string) => {
      const a = actions.current[id];
      const s = statesRef.current[id] ?? FRESH;
      if (!a || isLocked(s)) return;
      if (a.leftIds.some((l) => !s.pairs[l])) return;
      patch(id, { status: { kind: "checking" }, selected: null });
      try {
        const res = await a.check(a.leftIds.map((l) => s.pairs[l] ?? null));
        const marks: Record<string, boolean> = {};
        a.leftIds.forEach((l, i) => (marks[l] = res.results[i] ?? false));
        patch(
          id,
          res.correct
            ? {
                marks,
                status: {
                  kind: "correct",
                  explanation: res.explanation,
                  explanationTranslations: res.explanationTranslations,
                },
              }
            : {
                marks,
                status: { kind: "wrong" },
                wrongTries: (statesRef.current[id] ?? FRESH).wrongTries + 1,
              },
        );
      } catch (e) {
        patch(id, { status: { kind: "failed", stale: isActivityGone(e) } });
      }
    },
    [patch],
  );

  const reveal = useCallback(
    async (id: string) => {
      const a = actions.current[id];
      const s = statesRef.current[id] ?? FRESH;
      if (!a || isLocked(s)) return;
      patch(id, { status: { kind: "checking" }, selected: null });
      try {
        const res = await a.reveal();
        const pairs: Record<string, string> = {};
        const marks: Record<string, boolean> = {};
        a.leftIds.forEach((l, i) => {
          pairs[l] = res.pairs[i] ?? "";
          marks[l] = true;
        });
        patch(id, {
          pairs,
          marks,
          status: {
            kind: "revealed",
            explanation: res.explanation,
            explanationTranslations: res.explanationTranslations,
          },
        });
      } catch (e) {
        patch(id, { status: { kind: "failed", stale: isActivityGone(e) } });
      }
    },
    [patch],
  );

  const value = useMemo(
    () => ({
      states,
      register,
      actionsOf,
      select,
      clearSelection,
      check,
      reveal,
    }),
    [states, register, actionsOf, select, clearSelection, check, reveal],
  );
  return (
    <MatchingContext.Provider value={value}>
      {children}
    </MatchingContext.Provider>
  );
}

export function useHasMatchingProvider(): boolean {
  return useContext(MatchingContext) !== null;
}

/** The state and actions of one matching activity; null outside a provider. */
export function useMatching(activityId: string) {
  const ctx = useContext(MatchingContext);
  if (!ctx) return null;
  const s = ctx.states[activityId] ?? FRESH;
  return {
    state: s,
    locked: isLocked(s),
    register: ctx.register,
    check: () => ctx.check(activityId),
    reveal: () => ctx.reveal(activityId),
  };
}

/** How one linked item looks and behaves: selection, its pair number, its mark, and the toggle. */
export function useMatchingItem(
  activityId: string,
  blockId: string,
  side: MatchingSide,
) {
  const ctx = useContext(MatchingContext);
  if (!ctx) return null;
  const s = ctx.states[activityId] ?? FRESH;
  const lefts = ctx.actionsOf(activityId)?.leftIds ?? [];
  const left =
    side === "LEFT"
      ? blockId
      : Object.keys(s.pairs).find((l) => s.pairs[l] === blockId);
  const paired = left !== undefined && s.pairs[left] !== undefined;
  const number = paired ? lefts.indexOf(left as string) + 1 : 0;
  return {
    selected: s.selected?.id === blockId,
    /** 1-based number shared by the two items of a pair; null when the item is unpaired. */
    pairNumber: paired && number > 0 ? number : null,
    mark: paired ? (s.marks[left as string] ?? null) : null,
    locked: isLocked(s),
    toggle: () => ctx.select(activityId, blockId, side),
    clear: () => ctx.clearSelection(activityId),
  };
}
