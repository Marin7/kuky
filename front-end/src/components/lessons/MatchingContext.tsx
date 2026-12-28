import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  | { kind: "correct"; explanation?: string }
  | { kind: "revealed"; explanation?: string };

interface MatchingState {
  /** The item picked and waiting for one of the other side. */
  selected: { id: string; side: MatchingSide } | null;
  /** Right item id by left item id. */
  pairs: Record<string, string>;
  /**
   * Right/wrong by left item id. A pair with no mark is still being checked; a right pair is final;
   * a wrong one stays visible for WRONG_PAIR_MS, then its items are free again.
   */
  marks: Record<string, boolean>;
  status: MatchingStatus;
  /** Wrong pairs so far; "Mostrar respuesta" appears after a few. */
  wrongTries: number;
}

/** How long a wrong pair stays highlighted before its two items are unselected. */
const WRONG_PAIR_MS = 1000;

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
 * activity id. Every pair is checked as soon as it is made: a right one is locked, a wrong one can be
 * tried again. Each activity block registers its item order and its `check` / `reveal` (the server on
 * the public page, a local compare in the builder). Nothing is stored: a reload resets.
 */
export function MatchingProvider({ children }: { children: ReactNode }) {
  const [states, setStates] = useState<Record<string, MatchingState>>({});
  const statesRef = useRef(states);
  statesRef.current = states;
  const actions = useRef<Record<string, Actions>>({});

  const update = useCallback(
    (id: string, next: (s: MatchingState) => Partial<MatchingState>) => {
      setStates((all) => {
        const s = all[id] ?? FRESH;
        statesRef.current = { ...all, [id]: { ...s, ...next(s) } };
        return statesRef.current;
      });
    },
    [],
  );
  const patch = useCallback(
    (id: string, next: Partial<MatchingState>) => update(id, () => next),
    [update],
  );

  const register = useCallback((id: string, a: Actions) => {
    actions.current[id] = a;
  }, []);
  const actionsOf = useCallback((id: string) => actions.current[id], []);

  // One release timer per wrong pair, keyed by activity and left item.
  const wrongTimers = useRef(new Map<string, number>());
  useEffect(() => {
    const timers = wrongTimers.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const releaseLater = useCallback(
    (id: string, left: string) => {
      const key = `${id}:${left}`;
      window.clearTimeout(wrongTimers.current.get(key));
      const timer = window.setTimeout(() => {
        wrongTimers.current.delete(key);
        update(id, (s) => {
          if (s.marks[left] !== false) return {};
          const { [left]: _p, ...pairs } = s.pairs;
          const { [left]: _m, ...marks } = s.marks;
          void _p;
          void _m;
          const done =
            s.status.kind === "wrong" && !Object.values(marks).includes(false);
          return { pairs, marks, ...(done && { status: { kind: "idle" } }) };
        });
      }, WRONG_PAIR_MS);
      wrongTimers.current.set(key, timer);
    },
    [update],
  );

  /** Checks the pair just made, sent with the other standing pairs so the last one completes. */
  const checkPair = useCallback(
    async (id: string, left: string, pairs: Record<string, string>) => {
      const a = actions.current[id];
      if (!a) return;
      // Several pairs can be in flight at once: an answer only touches its own, still unmarked pair.
      const isPending = (s: MatchingState) =>
        !isLocked(s) &&
        s.pairs[left] === pairs[left] &&
        s.marks[left] === undefined;
      try {
        const res = await a.check(a.leftIds.map((l) => pairs[l] ?? null));
        const right = res.results[a.leftIds.indexOf(left)] ?? false;
        update(id, (s) => {
          if (res.correct) {
            if (s.status.kind === "revealed") return {};
            return {
              pairs,
              marks: Object.fromEntries(a.leftIds.map((l) => [l, true])),
              selected: null,
              status: { kind: "correct", explanation: res.explanation },
            };
          }
          if (!isPending(s)) return {};
          const marks = { ...s.marks, [left]: right };
          return right
            ? { marks }
            : {
                marks,
                status: { kind: "wrong" },
                wrongTries: s.wrongTries + 1,
              };
        });
        if (!right) releaseLater(id, left);
      } catch (e) {
        // Not checked: the two items are free again.
        update(id, (s) => {
          if (!isPending(s)) return {};
          const { [left]: _dropped, ...rest } = s.pairs;
          void _dropped;
          return {
            pairs: rest,
            status: { kind: "failed", stale: isActivityGone(e) },
          };
        });
      }
    },
    [update, releaseLater],
  );

  const select = useCallback(
    (id: string, blockId: string, side: MatchingSide) => {
      const s = statesRef.current[id] ?? FRESH;
      if (isLocked(s)) return;
      const pairedLeft = Object.keys(s.pairs).find(
        (l) => (side === "LEFT" ? l : s.pairs[l]) === blockId,
      );
      // A right pair is final, and one being checked waits for its answer.
      if (pairedLeft !== undefined && s.marks[pairedLeft] !== false) return;

      // Picking an item of a wrong pair frees that pair at once; the others stay until their timer ends.
      const pairs = { ...s.pairs };
      const marks = { ...s.marks };
      if (pairedLeft !== undefined) {
        delete pairs[pairedLeft];
        delete marks[pairedLeft];
      }
      const next = { pairs, marks, status: { kind: "idle" } as const };
      const sel = s.selected;

      // Pairing: an item of the other side is already waiting.
      if (sel && sel.side !== side) {
        const left = side === "LEFT" ? blockId : sel.id;
        pairs[left] = side === "LEFT" ? sel.id : blockId;
        patch(id, { ...next, selected: null });
        // Wrong pairs still on show are not part of the answer.
        const standing = Object.fromEntries(
          Object.entries(pairs).filter(([l]) => marks[l] !== false),
        );
        void checkPair(id, left, standing);
        return;
      }
      // Pick (or drop) the selection on this side.
      patch(id, {
        ...next,
        selected: sel && sel.id === blockId ? null : { id: blockId, side },
      });
    },
    [patch, checkPair],
  );

  const clearSelection = useCallback(
    (id: string) => {
      if ((statesRef.current[id] ?? FRESH).selected) {
        patch(id, { selected: null });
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
          status: { kind: "revealed", explanation: res.explanation },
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
      reveal,
    }),
    [states, register, actionsOf, select, clearSelection, reveal],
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
  const mark = paired ? (s.marks[left as string] ?? null) : null;
  // Pairs shown by "Mostrar respuesta" stay readable; only the ones the visitor found are greyed.
  const found = mark === true && s.status.kind !== "revealed";
  return {
    selected: s.selected?.id === blockId,
    /** 1-based number shared by the two items of a pair; null when the item is unpaired. */
    pairNumber: paired && number > 0 ? number : null,
    mark,
    /** In a pair the visitor got right: greyed out. */
    found,
    /** Cannot be activated any more. */
    locked: isLocked(s) || found,
    toggle: () => ctx.select(activityId, blockId, side),
    clear: () => ctx.clearSelection(activityId),
  };
}
