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
  type ActivityAnswerResult,
  type FillAnswerReveal,
} from "@/lib/pageBlocks";

/** What a visitor has done in one fill-in activity. Client state only: a reload resets it. */
export type FillStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | {
      kind: "correct";
      explanation?: string;
      explanationTranslations?: ExplanationTranslations;
    }
  | {
      kind: "revealed";
      answer: string;
      explanation?: string;
      explanationTranslations?: ExplanationTranslations;
    };

interface FillState {
  typed: string;
  status: FillStatus;
  wrongTries: number;
  hint: "empty" | "failed" | "stale" | null;
}

const FRESH: FillState = {
  typed: "",
  status: { kind: "idle" },
  wrongTries: 0,
  hint: null,
};

interface Actions {
  check: (typed: string) => Promise<ActivityAnswerResult>;
  reveal: () => Promise<FillAnswerReveal>;
}

interface ContextValue {
  states: Record<string, FillState>;
  register: (activityId: string, actions: Actions) => void;
  setTyped: (activityId: string, typed: string) => void;
  submit: (activityId: string) => Promise<void>;
  showSolution: (activityId: string) => Promise<void>;
}

const FillContext = createContext<ContextValue | null>(null);

/**
 * Page-level state of the fill-in activities (spec 076): an activity's answer box is an ordinary
 * text box block anywhere on the page, so what was typed, the feedback and the number of wrong
 * tries live here, keyed by activity id. Each activity block registers its `check`/`reveal` (the
 * server on the public page, a local compare in the builder). Nothing is stored: a reload resets.
 */
export function FillAnswerProvider({ children }: { children: ReactNode }) {
  const [states, setStates] = useState<Record<string, FillState>>({});
  const statesRef = useRef(states);
  statesRef.current = states;
  const actions = useRef<Record<string, Actions>>({});

  const patch = useCallback((id: string, next: Partial<FillState>) => {
    setStates((all) => ({ ...all, [id]: { ...(all[id] ?? FRESH), ...next } }));
  }, []);

  const register = useCallback((id: string, a: Actions) => {
    actions.current[id] = a;
  }, []);

  const setTyped = useCallback(
    (id: string, typed: string) => {
      const current = statesRef.current[id] ?? FRESH;
      patch(id, {
        typed,
        hint: current.hint === "empty" ? null : current.hint,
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
        current.status.kind === "revealed" ||
        current.status.kind === "checking"
      ) {
        return;
      }
      if (current.typed.trim() === "") {
        patch(id, { hint: "empty" });
        return;
      }
      patch(id, { hint: null, status: { kind: "checking" } });
      try {
        const result = await a.check(current.typed);
        if (result.correct) {
          patch(id, {
            status: {
              kind: "correct",
              explanation: result.explanation,
              explanationTranslations: result.explanationTranslations,
            },
          });
        } else {
          patch(id, {
            status: { kind: "wrong" },
            wrongTries: current.wrongTries + 1,
          });
        }
      } catch (e) {
        patch(id, {
          status: current.status,
          hint: isActivityGone(e) ? "stale" : "failed",
        });
      }
    },
    [patch],
  );

  const showSolution = useCallback(
    async (id: string) => {
      const current = statesRef.current[id] ?? FRESH;
      const a = actions.current[id];
      if (
        !a ||
        current.status.kind === "correct" ||
        current.status.kind === "revealed" ||
        current.status.kind === "checking"
      ) {
        return;
      }
      patch(id, { hint: null, status: { kind: "checking" } });
      try {
        const result = await a.reveal();
        patch(id, {
          status: {
            kind: "revealed",
            answer: result.answer,
            explanation: result.explanation,
            explanationTranslations: result.explanationTranslations,
          },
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
    () => ({ states, register, setTyped, submit, showSolution }),
    [states, register, setTyped, submit, showSolution],
  );
  return <FillContext.Provider value={value}>{children}</FillContext.Provider>;
}

/** The state of one fill-in activity plus its actions; `null` outside a FillAnswerProvider. */
// eslint-disable-next-line react-refresh/only-export-components
export function useFillAnswer(activityId: string) {
  const ctx = useContext(FillContext);
  if (!ctx) return null;
  const state = ctx.states[activityId] ?? FRESH;
  return {
    ...state,
    done: state.status.kind === "correct" || state.status.kind === "revealed",
    busy: state.status.kind === "checking",
    register: (a: Actions) => ctx.register(activityId, a),
    setTyped: (typed: string) => ctx.setTyped(activityId, typed),
    submit: () => ctx.submit(activityId),
    showSolution: () => ctx.showSolution(activityId),
  };
}

/** Whether a FillAnswerProvider surrounds the caller (the builder's plain blocks have none). */
// eslint-disable-next-line react-refresh/only-export-components
export function useHasFillAnswerProvider(): boolean {
  return useContext(FillContext) !== null;
}
