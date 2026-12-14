import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  REVEAL_MS,
  nextPending,
  playLetterWheel,
  startLetterWheel,
  type ApiError,
  type CloseKind,
  type LetterState,
  type LetterWheelStart,
  type WheelAnswer,
  type WheelState,
} from "@/lib/letterWheel";
import { useCountdown } from "@/lib/useCountdown";

export type GamePhase = "START" | "PLAYING" | "FINISHED";
export type GameError = "signedOut" | "gone" | "changed" | "network" | null;
export type AnswerResult = "sent" | "empty" | "ignored";
/**
 * A word shown for a moment: after a wrong answer (`close` absent), or after a right answer that
 * was only close (`close` set, `word` = the accepted spelling).
 */
export interface WordReveal {
  letter: string;
  word: string;
  close?: CloseKind;
}

function initialState(start: LetterWheelStart): WheelState {
  return {
    status: "PLAYING",
    letters: start.letters.map((l) => ({ letter: l.letter, state: "PENDING" })),
    right: 0,
    wrong: 0,
    pending: start.letters.length,
  };
}

function stateMap(st: WheelState | null): Record<string, LetterState> {
  const map: Record<string, LetterState> = {};
  for (const l of st?.letters ?? []) map[l.letter] = l.state;
  return map;
}

function mapError(e: unknown): GameError {
  const err = e as ApiError;
  if (err?.status === 401) return "signedOut";
  if (err?.status === 404) return "gone";
  if (err?.status === 409 && err.error === "LETTER_WHEEL_CHANGED")
    return "changed";
  return "network";
}

function stopTimer(ref: { current: number | null }) {
  if (ref.current !== null) {
    window.clearTimeout(ref.current);
    ref.current = null;
  }
}

/**
 * One game of "La rueda de letras" (spec 092). The server is the referee: every answer sends the
 * game's whole answer history and the judged state comes back (a word only once its letter was
 * answered wrong, or once the game is finished). Passing, the order of the letters, the reveal
 * pause after a miss or a "¡Casi!" and the optional timer are all handled here.
 */
export function useLetterWheelGame(wheelId: string) {
  const { t } = useTranslation();
  const [start, setStart] = useState<LetterWheelStart | null>(null);
  const [phase, setPhase] = useState<GamePhase>("START");
  const [error, setError] = useState<GameError>(null);
  const [state, setState] = useState<WheelState | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [reveal, setReveal] = useState<WordReveal | null>(null);
  const [busy, setBusy] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [timeLeftAtEnd, setTimeLeftAtEnd] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  const history = useRef<WheelAnswer[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const revealTimer = useRef<number | null>(null);
  const startRef = useRef<LetterWheelStart | null>(null);
  // Read inside async callbacks, so they are kept in refs as well as state.
  const phaseRef = useRef<GamePhase>("START");
  const deadlineRef = useRef<number | null>(null);

  const states = useMemo(() => stateMap(state), [state]);
  // A network error only blocks the answer that failed; the others stop the game.
  const blocked = error !== null && error !== "network";

  const goPhase = (p: GamePhase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const goDeadline = (d: number | null) => {
    deadlineRef.current = d;
    setDeadline(d);
  };

  useEffect(() => {
    let alive = true;
    stopTimer(revealTimer);
    queue.current = Promise.resolve();
    history.current = [];
    startRef.current = null;
    phaseRef.current = "START";
    deadlineRef.current = null;
    setStart(null);
    setPhase("START");
    setError(null);
    setState(null);
    setActive(null);
    setReveal(null);
    setDeadline(null);
    setTimeLeftAtEnd(null);
    setTimedOut(false);
    setAnnouncement("");
    startLetterWheel(wheelId)
      .then((s) => {
        if (!alive) return;
        startRef.current = s;
        setStart(s);
        setState(initialState(s));
      })
      .catch((e: unknown) => {
        if (alive) setError(mapError(e));
      });
    return () => {
      alive = false;
      stopTimer(revealTimer);
    };
  }, [wheelId, loadKey]);

  /** Screen-reader text for a letter becoming active: letter, hint and clue. */
  const activeText = useCallback(
    (letter: string | null) => {
      const clue = startRef.current?.letters.find((l) => l.letter === letter);
      if (!clue) return "";
      const hint = t(`games.letterWheel.hint.${clue.mode}`, {
        letter: clue.letter,
      });
      return t("games.letterWheel.sr.active", {
        letter: clue.letter,
        hint,
        clue: clue.clue,
      });
    },
    [t],
  );

  const activate = useCallback(
    (from: string, map: Record<string, LetterState>, prefix = "") => {
      const order = startRef.current?.letters.map((l) => l.letter) ?? [];
      const next = nextPending(order, map, from);
      setActive(next);
      setAnnouncement(`${prefix} ${activeText(next)}`.trim());
    },
    [activeText],
  );

  const endGame = useCallback((st: WheelState, byTimeout: boolean) => {
    stopTimer(revealTimer);
    const d = deadlineRef.current;
    setTimeLeftAtEnd(
      d === null || byTimeout
        ? null
        : Math.max(0, Math.ceil((d - Date.now()) / 1000)),
    );
    setReveal(null);
    setState(st);
    setActive(null);
    goPhase("FINISHED");
    goDeadline(null);
  }, []);

  /** Starts a game, with or without a timer (seconds). */
  const begin = useCallback(
    (timerSeconds: number | null) => {
      const s = startRef.current;
      if (!s) return;
      stopTimer(revealTimer);
      queue.current = Promise.resolve();
      history.current = [];
      setState(initialState(s));
      setReveal(null);
      setError(null);
      setTimedOut(false);
      setTimeLeftAtEnd(null);
      goDeadline(timerSeconds ? Date.now() + timerSeconds * 1000 : null);
      goPhase("PLAYING");
      const first = s.letters[0]?.letter ?? null;
      setActive(first);
      setAnnouncement(activeText(first));
    },
    [activeText],
  );

  const continueAfterReveal = useCallback(() => {
    stopTimer(revealTimer);
    if (!reveal) return;
    setReveal(null);
    if (phaseRef.current === "PLAYING") activate(reveal.letter, states);
  }, [reveal, activate, states]);

  // The reveal pause ends on its own after REVEAL_MS (the latest callback, read through a ref).
  const continueRef = useRef(continueAfterReveal);
  useEffect(() => {
    continueRef.current = continueAfterReveal;
  }, [continueAfterReveal]);
  useEffect(() => {
    if (!reveal) return;
    revealTimer.current = window.setTimeout(
      () => continueRef.current(),
      REVEAL_MS,
    );
    return () => stopTimer(revealTimer);
  }, [reveal]);

  const answer = useCallback(
    (text: string): AnswerResult => {
      const s = startRef.current;
      if (!s || phase !== "PLAYING" || reveal || busy || !active || blocked) {
        return "ignored";
      }
      if (!text.trim()) return "empty";
      const letter = active;
      const entry = { letter, answer: text.trim() };
      history.current = [...history.current, entry];
      const sent = history.current;
      setBusy(true);
      queue.current = queue.current.then(async () => {
        try {
          const st = await playLetterWheel(s.id, s.version, sent, false);
          if (phaseRef.current !== "PLAYING") return;
          setError(null);
          const mine = st.letters.find((l) => l.letter === letter);
          const wrongText = t("games.letterWheel.sr.wrong", {
            word: mine?.word ?? "",
          });
          const rightText =
            mine?.close && mine.closeTo
              ? t("games.letterWheel.sr.close", { word: mine.closeTo })
              : t("games.letterWheel.sr.right");
          if (st.status === "FINISHED") {
            // The last letter goes straight to the result (which shows the word).
            setAnnouncement(mine?.state === "RIGHT" ? rightText : wrongText);
            endGame(st, false);
          } else if (mine?.state === "WRONG") {
            setState(st);
            setReveal({ letter, word: mine.word ?? "" });
            setAnnouncement(wrongText);
          } else if (mine?.close && mine.closeTo) {
            setState(st);
            setReveal({ letter, word: mine.closeTo, close: mine.close });
            setAnnouncement(rightText);
          } else {
            setState(st);
            activate(letter, stateMap(st), rightText);
          }
        } catch (e) {
          const err = mapError(e);
          // After a network error the player may send the same answer again.
          if (err === "network")
            history.current = history.current.filter((a) => a !== entry);
          setError(err);
        } finally {
          setBusy(false);
        }
      });
      return "sent";
    },
    [phase, reveal, busy, active, blocked, t, endGame, activate],
  );

  const pass = useCallback(() => {
    if (phase !== "PLAYING" || reveal || busy || !active || blocked) return;
    setError(null);
    activate(active, states);
  }, [phase, reveal, busy, active, blocked, activate, states]);

  /** Ends the game now (Terminar, or the time running out) and shows the result. */
  const finish = useCallback(
    (byTimeout = false) => {
      const s = startRef.current;
      if (!s || phaseRef.current !== "PLAYING") return;
      stopTimer(revealTimer);
      setReveal(null);
      if (byTimeout) setTimedOut(true);
      queue.current = queue.current.then(async () => {
        if (phaseRef.current !== "PLAYING") return;
        try {
          const st = await playLetterWheel(
            s.id,
            s.version,
            history.current,
            true,
          );
          endGame(st, byTimeout);
        } catch (e) {
          // A changed or deleted wheel shows its message, never a result.
          setError(mapError(e));
          goDeadline(null);
        }
      });
    },
    [endGame],
  );

  const onExpire = useCallback(() => finish(true), [finish]);
  const secondsLeft = useCountdown(
    phase === "PLAYING" ? deadline : null,
    onExpire,
  );

  /** Back to the start screen of the same wheel (reloads it, so a changed wheel is fresh). */
  const restart = useCallback(() => setLoadKey((k) => k + 1), []);

  return {
    start,
    phase,
    error,
    state,
    states,
    active,
    reveal,
    busy,
    secondsLeft,
    timeLeftAtEnd,
    timedOut,
    announcement,
    begin,
    answer,
    pass,
    continueAfterReveal,
    finish,
    restart,
  };
}
