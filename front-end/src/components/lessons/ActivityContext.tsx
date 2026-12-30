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
import { usePageAudio } from "./PageAudioContext";

/** What a visitor has done in one activity. Client state only: a reload resets it. */
export type ActivityStatus =
  | { kind: "idle" }
  | { kind: "checking"; id: string }
  | { kind: "wrong"; id: string }
  | { kind: "correct"; id: string; explanation?: string };

interface ActivityState {
  status: ActivityStatus;
  failed: boolean;
  /** The failure is a stale activity (spec 079), not a network/server error. */
  stale?: boolean;
}

const IDLE: ActivityState = { status: { kind: "idle" }, failed: false };

type Check = (
  activityId: string,
  answerId: string,
) => Promise<ActivityAnswerResult>;

const NO_IDS: ReadonlySet<string> = new Set();
const NO_CLIPS: Record<string, string> = {};

interface ContextValue {
  /** Activities whose right answer plays its clip when chosen. */
  soundIds: ReadonlySet<string>;
  states: Record<string, ActivityState>;
  choose: (activityId: string, answerId: string) => Promise<void>;
}

const ActivityContext = createContext<ContextValue | null>(null);

/**
 * Page-level state of the activities (spec 074): an activity's answer buttons are ordinary blocks
 * anywhere on the page, so the clicked answer and the feedback live here, keyed by activity id.
 * `check` is the server on the public page (default) or a local comparison in the builder.
 * In the activities of `soundIds` the right answer plays its clip (`clips`: answer id → URL) when chosen.
 */
export function ActivityProvider({
  check = checkActivityAnswer,
  soundIds = NO_IDS,
  clips = NO_CLIPS,
  children,
}: {
  check?: Check;
  soundIds?: ReadonlySet<string>;
  clips?: Record<string, string>;
  children: ReactNode;
}) {
  const [states, setStates] = useState<Record<string, ActivityState>>({});
  const audio = usePageAudio();
  const play = audio?.play;
  const prepare = audio?.prepare;

  const choose = useCallback(
    async (activityId: string, answerId: string) => {
      const current = states[activityId] ?? IDLE;
      if (
        current.status.kind === "correct" ||
        current.status.kind === "checking"
      ) {
        return;
      }
      const set = (next: ActivityState) =>
        setStates((all) => ({ ...all, [activityId]: next }));
      set({ status: { kind: "checking", id: answerId }, failed: false });
      const clip = soundIds.has(activityId) ? clips[answerId] : undefined;
      if (clip) prepare?.(clip);
      try {
        const result = await check(activityId, answerId);
        if (result.correct && clip) play?.(answerId, clip);
        set({
          status: result.correct
            ? { kind: "correct", id: answerId, explanation: result.explanation }
            : { kind: "wrong", id: answerId },
          failed: false,
        });
      } catch (e) {
        set({ status: current.status, failed: true, stale: isActivityGone(e) });
      }
    },
    [states, check, soundIds, clips, play, prepare],
  );

  const value = useMemo(
    () => ({ states, choose, soundIds }),
    [states, choose, soundIds],
  );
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
    /** The answers show no sound icon: the right one plays when chosen. */
    soundOnCorrect: ctx.soundIds.has(activityId),
    choose: (answerId: string) => ctx.choose(activityId, answerId),
  };
}
