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
import { isActivityGone, type MultiBlankResult } from "@/lib/pageBlocks";

/** What a visitor has done in one multi-blank activity. Client state only: a reload resets it. */
export type MultiBlankStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | {
      kind: "correct";
      explanation?: string;
      explanationTranslations?: ExplanationTranslations;
    };

interface BlankState {
  /** What was typed, by linked box id. */
  typed: Record<string, string>;
  /** Right/wrong per linked box id from the last check; edited boxes are cleared. */
  results: Record<string, boolean>;
  status: MultiBlankStatus;
  hint: "empty" | "failed" | "stale" | null;
}

const FRESH: BlankState = {
  typed: {},
  results: {},
  status: { kind: "idle" },
  hint: null,
};

interface Actions {
  /** The linked boxes in check order. */
  blankIds: string[];
  check: (answers: string[]) => Promise<MultiBlankResult>;
}

interface ContextValue {
  states: Record<string, BlankState>;
  register: (activityId: string, actions: Actions) => void;
  setTyped: (activityId: string, inputId: string, text: string) => void;
  submit: (activityId: string) => Promise<void>;
}

const BlankContext = createContext<ContextValue | null>(null);

/**
 * Page-level state of the multi-blank activities: each blank is an ordinary text box block anywhere on
 * the page, so what was typed, the per-box marks and the feedback live here, keyed by activity id.
 * Each activity block registers its `check` and box order (the server on the public page, a local
 * compare in the builder). Nothing is stored: a reload resets.
 */
export function MultiBlankProvider({ children }: { children: ReactNode }) {
  const [states, setStates] = useState<Record<string, BlankState>>({});
  const statesRef = useRef(states);
  statesRef.current = states;
  const actions = useRef<Record<string, Actions>>({});

  const patch = useCallback((id: string, next: Partial<BlankState>) => {
    setStates((all) => ({ ...all, [id]: { ...(all[id] ?? FRESH), ...next } }));
  }, []);

  const register = useCallback((id: string, a: Actions) => {
    actions.current[id] = a;
  }, []);

  const setTyped = useCallback(
    (id: string, inputId: string, text: string) => {
      const current = statesRef.current[id] ?? FRESH;
      if (current.status.kind === "correct") return;
      const { [inputId]: _dropped, ...results } = current.results;
      void _dropped;
      patch(id, {
        typed: { ...current.typed, [inputId]: text },
        results,
        hint: current.hint === "empty" ? null : current.hint,
        // A wrong banner stays only while the boxes it flagged are unchanged.
        status:
          current.status.kind === "wrong" ? { kind: "idle" } : current.status,
      });
    },
    [patch],
  );

  const submit = useCallback(
    async (id: string) => {
      const current = statesRef.current[id] ?? FRESH;
      const a = actions.current[id];
      if (
        !a ||
        current.status.kind === "correct" ||
        current.status.kind === "checking"
      ) {
        return;
      }
      const answers = a.blankIds.map((b) => current.typed[b] ?? "");
      if (answers.some((x) => x.trim() === "")) {
        patch(id, { hint: "empty" });
        return;
      }
      patch(id, { hint: null, status: { kind: "checking" } });
      try {
        const result = await a.check(answers);
        const results: Record<string, boolean> = {};
        a.blankIds.forEach((b, i) => {
          results[b] = result.results[i] === true;
        });
        patch(id, {
          results,
          status: result.correct
            ? {
                kind: "correct",
                explanation: result.explanation,
                explanationTranslations: result.explanationTranslations,
              }
            : { kind: "wrong" },
        });
      } catch (e) {
        patch(id, {
          status: current.status,
          hint: isActivityGone(e) ? "stale" : "failed",
        });
      }
    },
    [patch],
  );

  const value = useMemo(
    () => ({ states, register, setTyped, submit }),
    [states, register, setTyped, submit],
  );
  return (
    <BlankContext.Provider value={value}>{children}</BlankContext.Provider>
  );
}

/** The state of one multi-blank activity plus its actions; `null` outside a MultiBlankProvider. */
// eslint-disable-next-line react-refresh/only-export-components
export function useMultiBlank(activityId: string) {
  const ctx = useContext(BlankContext);
  if (!ctx) return null;
  const state = ctx.states[activityId] ?? FRESH;
  return {
    ...state,
    done: state.status.kind === "correct",
    busy: state.status.kind === "checking",
    register: (a: Actions) => ctx.register(activityId, a),
    setTyped: (inputId: string, text: string) =>
      ctx.setTyped(activityId, inputId, text),
    submit: () => ctx.submit(activityId),
  };
}

/** Whether a MultiBlankProvider surrounds the caller (the builder's plain blocks have none). */
// eslint-disable-next-line react-refresh/only-export-components
export function useHasMultiBlankProvider(): boolean {
  return useContext(BlankContext) !== null;
}
