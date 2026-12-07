import type { ExplanationTranslations } from "@/lib/translations";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  checkActivityAnswer,
  isActivityGone,
  type ActivityAnswerResult,
} from "@/lib/pageBlocks";

/** What a visitor has done in one activity. Client state only: a reload resets it. */
export type ActivityStatus =
  | { kind: "idle" }
  | { kind: "checking"; id: string }
  | { kind: "wrong"; id: string }
  | {
      kind: "correct";
      id: string;
      explanation?: string;
      explanationTranslations?: ExplanationTranslations;
    };

interface ActivityState {
  status: ActivityStatus;
  failed: boolean;
  /** The failure is a stale activity (spec 079), not a network/server error. */
  stale?: boolean;
}

const IDLE: ActivityState = { status: { kind: "idle" }, failed: false };

type Check = (
  activityId: string,
  buttonId: string,
) => Promise<ActivityAnswerResult>;

interface ContextValue {
  states: Record<string, ActivityState>;
  choose: (activityId: string, buttonId: string) => Promise<void>;
}

const ActivityContext = createContext<ContextValue | null>(null);

/**
 * Page-level state of the activities (spec 074): an activity's answer buttons are ordinary blocks
 * anywhere on the page, so the clicked answer and the feedback live here, keyed by activity id.
 * `check` is the server on the public page (default) or a local comparison in the builder.
 */
export function ActivityProvider({
  check = checkActivityAnswer,
  children,
}: {
  check?: Check;
  children: ReactNode;
}) {
  const [states, setStates] = useState<Record<string, ActivityState>>({});

  const choose = useCallback(
    async (activityId: string, buttonId: string) => {
      const current = states[activityId] ?? IDLE;
      if (
        current.status.kind === "correct" ||
        current.status.kind === "checking"
      ) {
        return;
      }
      const set = (next: ActivityState) =>
        setStates((all) => ({ ...all, [activityId]: next }));
      set({ status: { kind: "checking", id: buttonId }, failed: false });
      try {
        const result = await check(activityId, buttonId);
        set({
          status: result.correct
            ? {
                kind: "correct",
                id: buttonId,
                explanation: result.explanation,
                explanationTranslations: result.explanationTranslations,
              }
            : { kind: "wrong", id: buttonId },
          failed: false,
        });
      } catch (e) {
        set({ status: current.status, failed: true, stale: isActivityGone(e) });
      }
    },
    [states, check],
  );

  const value = useMemo(() => ({ states, choose }), [states, choose]);
  return (
    <ActivityContext.Provider value={value}>
      {children}
    </ActivityContext.Provider>
  );
}

/** The state of one activity plus a way to answer it; `null` outside an ActivityProvider. */
export function useActivity(activityId: string) {
  const ctx = useContext(ActivityContext);
  if (!ctx) return null;
  const state = ctx.states[activityId] ?? IDLE;
  return {
    ...state,
    locked: state.status.kind === "correct" || state.status.kind === "checking",
    choose: (buttonId: string) => ctx.choose(activityId, buttonId),
  };
}
