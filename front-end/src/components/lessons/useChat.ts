import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatActions } from "@/lib/chatActivity";
import {
  isActivityGone,
  type ChatPublicMessage,
  type ChatReplyInput,
} from "@/lib/pageBlocks";

/** How long the contact "writes" before each following message. */
const PAUSE_MS = 800;

export type ChatEntry =
  | { from: "contact"; message: ChatPublicMessage }
  /** `right`: the learner found it; false when it was shown to them. */
  | { from: "me"; step: number; text: string; right: boolean };

export type ChatStatus =
  | "idle"
  | "checking"
  | "wrong"
  | "right"
  | "revealed"
  | "failed"
  | "stale";

interface ChatState {
  /** The conversation so far: the contact's messages and the replies the learner sent. */
  shown: ChatEntry[];
  /** Received messages that have not appeared yet. */
  queue: ChatPublicMessage[];
  wrongOptions: number[];
  typed: string;
  wrongTries: number;
  status: ChatStatus;
  explanation?: string;
}

/**
 * One conversation being played (spec 098). Nothing is stored: leaving the page starts it again. The opening is
 * there at once; the messages that follow a right reply appear one by one, or together after one pause with reduced motion. A
 * request that fails is not a try.
 *
 * With `paced` (a scene, spec 099) only one message at a time appears, and the learner brings the next one with
 * `goOn`.
 */
export function useChat(actions: ChatActions, { paced = false } = {}) {
  const [state, setState] = useState<ChatState>(() => ({
    shown: (paced ? actions.opening.slice(0, 1) : actions.opening).map(
      (message) => ({ from: "contact", message }),
    ),
    queue: paced ? actions.opening.slice(1) : [],
    wrongOptions: [],
    typed: "",
    wrongTries: 0,
    status: "idle",
  }));
  // A second click arrives before the "checking" state is rendered.
  const busy = useRef(false);

  const { queue, shown } = state;
  useEffect(() => {
    if (paced || queue.length === 0) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () =>
        setState((s) => {
          const count = still ? s.queue.length : 1;
          return {
            ...s,
            shown: [
              ...s.shown,
              ...s.queue
                .slice(0, count)
                .map((message) => ({ from: "contact" as const, message })),
            ],
            queue: s.queue.slice(count),
          };
        }),
      PAUSE_MS,
    );
    return () => clearTimeout(timer);
  }, [queue, paced]);

  const last = shown[shown.length - 1];
  const current =
    queue.length === 0 && last?.from === "contact" && last.message.reply
      ? last.message
      : null;
  const done = shown.length > 0 && queue.length === 0 && current === null;

  const run = async (request: () => Promise<Partial<ChatState>>) => {
    if (busy.current) return;
    busy.current = true;
    setState((s) => ({ ...s, status: "checking" }));
    try {
      const next = await request();
      setState((s) => ({ ...s, ...next }));
    } catch (e) {
      setState((s) => ({
        ...s,
        status: isActivityGone(e) ? "stale" : "failed",
      }));
    } finally {
      busy.current = false;
    }
  };

  /** The learner's message appears and the conversation goes on. */
  const advance = (
    status: "right" | "revealed",
    text: string,
    result: { next?: ChatPublicMessage[]; explanation?: string },
  ): Partial<ChatState> => ({
    shown: [
      ...shown,
      { from: "me", step: current!.step, text, right: status === "right" },
      ...(paced ? (result.next ?? []).slice(0, 1) : []).map((message) => ({
        from: "contact" as const,
        message,
      })),
    ],
    queue: paced ? (result.next ?? []).slice(1) : (result.next ?? []),
    wrongOptions: [],
    typed: "",
    wrongTries: 0,
    status,
    explanation: result.explanation,
  });

  const send = (input: ChatReplyInput, text: string) => {
    if (!current) return;
    const step = current.step;
    void run(async () => {
      const result = await actions.check(step, input);
      if (result.correct) return advance("right", text, result);
      return "option" in input
        ? {
            status: "wrong",
            wrongOptions: [...state.wrongOptions, input.option],
          }
        : { status: "wrong", wrongTries: state.wrongTries + 1 };
    });
  };

  return {
    ...state,
    current,
    done,
    choose: (option: number) => {
      if (
        current?.reply?.kind === "OPTIONS" &&
        !state.wrongOptions.includes(option)
      )
        send({ option }, current.reply.options[option]);
    },
    /** Paced only: the next waiting message appears. */
    goOn: () =>
      setState((s) =>
        s.queue.length === 0
          ? s
          : {
              ...s,
              shown: [...s.shown, { from: "contact", message: s.queue[0] }],
              queue: s.queue.slice(1),
              status: "idle",
            },
      ),
    setTyped: useCallback(
      (typed: string) =>
        setState((s) => ({
          ...s,
          typed,
          status: s.status === "checking" ? s.status : "idle",
        })),
      [],
    ),
    sendTyped: () => {
      const text = state.typed.trim();
      if (text !== "") send({ answer: text }, text);
    },
    reveal: () => {
      if (!current) return;
      const step = current.step;
      void run(async () => {
        const result = await actions.reveal(step);
        return advance("revealed", result.answer, result);
      });
    },
  };
}
