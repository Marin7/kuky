import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { shuffle } from "@/lib/choiceSort";
import {
  RIGHT_MS,
  pickItem,
  startOddOneOutSet,
  type ApiError,
  type OddOneOutGroupCard,
  type OddOneOutStart,
} from "@/lib/oddOneOut";
import { useCountdown } from "@/lib/useCountdown";

export type RoundPhase = "START" | "PLAYING" | "FINISHED";
export type RoundError = "signedOut" | "gone" | "changed" | "network" | null;

/** What the server said about one pick. */
export interface PickedGroup {
  correct: boolean;
  pickedId: string;
  intruderId: string;
  explanation: string;
}

export interface Feedback extends PickedGroup {
  groupId: string;
}

export type GroupOutcome = "WRONG" | "UNANSWERED" | "RIGHT";
const ORDER: Record<GroupOutcome, number> = {
  WRONG: 0,
  UNANSWERED: 1,
  RIGHT: 2,
};

export interface ResultRow {
  group: OddOneOutGroupCard;
  /** The group's items in the arrangement shown during the round. */
  itemIds: string[];
  outcome: GroupOutcome;
  picked?: PickedGroup;
}

function mapError(e: unknown): RoundError {
  const err = e as ApiError;
  if (err?.status === 401) return "signedOut";
  if (err?.status === 404) return "gone";
  if (err?.status === 409 && err.error === "ODD_ONE_OUT_SET_CHANGED")
    return "changed";
  return "network";
}

/**
 * One round of "El intruso" (spec 095). The server judges each pick on its own and is the only
 * source of an intruder; there is no reveal, so groups never answered stay without their answer.
 * The order of the groups and of each group's items, the countdown, the pause after a right pick and
 * "Repasar fallos" (a round of only the missed groups) are all handled here. Nothing is stored.
 */
export function useOddOneOutRound(setId: string) {
  const { t } = useTranslation();
  const [start, setStart] = useState<OddOneOutStart | null>(null);
  const [phase, setPhase] = useState<RoundPhase>("START");
  const [error, setError] = useState<RoundError>(null);
  const [minutes, setMinutes] = useState<number>(0);
  const [roundIds, setRoundIds] = useState<string[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [itemOrder, setItemOrder] = useState<Record<string, string[]>>({});
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, PickedGroup>>({});
  const [pending, setPending] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [usedSeconds, setUsedSeconds] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  const startRef = useRef<OddOneOutStart | null>(null);
  const phaseRef = useRef<RoundPhase>("START");
  const roundRef = useRef(0);
  const lockRef = useRef(false);
  const previousOrder = useRef<string[] | undefined>(undefined);
  const previousItems = useRef<Record<string, string[]>>({});
  const startedAt = useRef(0);
  /** Set once the last group is answered: the clock has stopped. */
  const stoppedAt = useRef<number | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, OddOneOutGroupCard>();
    for (const g of start?.groups ?? []) map.set(g.id, g);
    return map;
  }, [start]);

  const goPhase = (p: RoundPhase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => {
    let alive = true;
    roundRef.current++;
    startRef.current = null;
    previousOrder.current = undefined;
    previousItems.current = {};
    setStart(null);
    goPhase("START");
    setError(null);
    setOrder([]);
    setIndex(0);
    setResults({});
    setPending(null);
    setFeedback(null);
    setDeadline(null);
    setAnnouncement("");
    startOddOneOutSet(setId)
      .then((s) => {
        if (!alive) return;
        startRef.current = s;
        setStart(s);
        setRoundIds(s.groups.map((g) => g.id));
      })
      .catch((e: unknown) => {
        if (alive) setError(mapError(e));
      });
    return () => {
      alive = false;
    };
  }, [setId, loadKey]);

  const groupSpeech = useCallback(
    (n: number, total: number) =>
      t("games.oddOneOut.groupProgress", { n, total }),
    [t],
  );

  /** Starts a round over `roundIds`, with the chosen time limit. */
  const begin = useCallback(() => {
    const s = startRef.current;
    if (!s || roundIds.length === 0) return;
    roundRef.current++;
    lockRef.current = false;
    const o = shuffle(roundIds, previousOrder.current);
    previousOrder.current = o;
    const items: Record<string, string[]> = {};
    for (const id of o) {
      const g = s.groups.find((x) => x.id === id);
      if (!g) continue;
      items[id] = shuffle(
        g.items.map((i) => i.id),
        previousItems.current[id],
      );
      previousItems.current[id] = items[id];
    }
    setOrder(o);
    setItemOrder(items);
    setIndex(0);
    setResults({});
    setPending(null);
    setFeedback(null);
    setError(null);
    setTimedOut(false);
    setUsedSeconds(0);
    startedAt.current = Date.now();
    stoppedAt.current = null;
    setDeadline(minutes > 0 ? Date.now() + minutes * 60_000 : null);
    goPhase("PLAYING");
    setAnnouncement(groupSpeech(1, o.length));
  }, [roundIds, minutes, groupSpeech]);

  const elapsedSeconds = useCallback(() => {
    const end = stoppedAt.current ?? Date.now();
    const s = Math.round((end - startedAt.current) / 1000);
    return minutes > 0 ? Math.min(minutes * 60, s) : s;
  }, [minutes]);

  const finish = useCallback(
    (byTimeout: boolean) => {
      if (phaseRef.current !== "PLAYING") return;
      goPhase("FINISHED");
      roundRef.current++;
      lockRef.current = false;
      setFeedback(null);
      setPending(null);
      setDeadline(null);
      setTimedOut(byTimeout);
      setUsedSeconds(byTimeout ? minutes * 60 : elapsedSeconds());
      setAnnouncement(
        t(byTimeout ? "games.oddOneOut.sr.timeUp" : "games.oddOneOut.sr.over"),
      );
    },
    [minutes, elapsedSeconds, t],
  );

  /** Continuar / Enter (or the pause after a right pick): the next group, or the result. */
  const continueRound = useCallback(() => {
    if (phaseRef.current !== "PLAYING" || !feedback) return;
    const next = index + 1;
    if (next >= order.length) {
      finish(false);
      return;
    }
    lockRef.current = false;
    setFeedback(null);
    setIndex(next);
    setAnnouncement(groupSpeech(next + 1, order.length));
  }, [feedback, index, order.length, finish, groupSpeech]);

  // A right pick moves on by itself after RIGHT_MS (the latest callback, read through a ref).
  const continueRef = useRef(continueRound);
  useEffect(() => {
    continueRef.current = continueRound;
  }, [continueRound]);
  useEffect(() => {
    if (!feedback?.correct) return;
    const timer = window.setTimeout(() => continueRef.current(), RIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const current = phase === "PLAYING" ? groups.get(order[index]) : undefined;
  const canPick =
    phase === "PLAYING" && !!current && pending === null && !feedback;

  /** Picks `itemId` as the intruder of the group in play; one pick per group. */
  const pick = useCallback(
    (itemId: string) => {
      const s = startRef.current;
      if (!s || !canPick || !current || lockRef.current) return;
      const group = current;
      const at = index;
      const round = roundRef.current;
      lockRef.current = true;
      setPending(itemId);
      setError(null);
      pickItem(s.id, s.version, group.id, itemId)
        .then((r) => {
          if (round !== roundRef.current) return;
          const picked: PickedGroup = { pickedId: itemId, ...r };
          setResults((prev) => ({ ...prev, [group.id]: picked }));
          setFeedback({ groupId: group.id, ...picked });
          setPending(null);
          if (at + 1 >= order.length) {
            // Every group answered: the clock stops while the last answer is shown.
            stoppedAt.current = Date.now();
            setDeadline(null);
          }
          const intruder =
            group.items.find((i) => i.id === r.intruderId)?.text ?? "";
          setAnnouncement(
            [
              r.correct
                ? t("games.oddOneOut.correct")
                : t("games.oddOneOut.wrong", { intruder }),
              r.explanation,
            ]
              .filter(Boolean)
              .join(" "),
          );
        })
        .catch((e: unknown) => {
          if (round !== roundRef.current) return;
          lockRef.current = false;
          setPending(null);
          // A network error only blocks this pick: the group stays in play.
          setError(mapError(e));
        });
    },
    [canPick, current, index, order.length, t],
  );

  const onExpire = useCallback(() => finish(true), [finish]);
  const secondsLeft = useCountdown(
    phase === "PLAYING" ? deadline : null,
    onExpire,
  );

  const rows = useMemo<ResultRow[]>(() => {
    if (phase !== "FINISHED") return [];
    return order
      .flatMap((id): ResultRow[] => {
        const group = groups.get(id);
        if (!group) return [];
        const picked = results[id];
        const outcome: GroupOutcome = !picked
          ? "UNANSWERED"
          : picked.correct
            ? "RIGHT"
            : "WRONG";
        return [{ group, itemIds: itemOrder[id], outcome, picked }];
      })
      .sort((a, b) => ORDER[a.outcome] - ORDER[b.outcome]);
  }, [phase, order, groups, results, itemOrder]);

  const missedIds = useMemo(
    () => order.filter((id) => !results[id]?.correct),
    [order, results],
  );

  const backToStart = useCallback((ids: string[]) => {
    roundRef.current++;
    lockRef.current = false;
    setRoundIds(ids);
    goPhase("START");
    setAnnouncement("");
  }, []);

  /** The whole set again, from its start screen. */
  const playAgain = useCallback(() => {
    const s = startRef.current;
    if (s) backToStart(s.groups.map((g) => g.id));
  }, [backToStart]);

  /** Only the groups that were wrong or not answered, from the start screen. */
  const reviewMistakes = useCallback(() => {
    if (missedIds.length > 0) backToStart(missedIds);
  }, [missedIds, backToStart]);

  /** Reloads the set (after it changed) and goes back to its start screen. */
  const reload = useCallback(() => setLoadKey((k) => k + 1), []);

  const right = Object.values(results).filter((r) => r.correct).length;

  return {
    start,
    phase,
    error,
    minutes,
    setMinutes,
    roundIds,
    current,
    itemIds: current ? (itemOrder[current.id] ?? []) : [],
    index,
    total: order.length,
    canPick,
    pending,
    feedback,
    right,
    wrong: Object.keys(results).length - right,
    secondsLeft,
    usedSeconds,
    timedOut,
    rows,
    missedCount: missedIds.length,
    announcement,
    begin,
    pick,
    continueRound,
    playAgain,
    reviewMistakes,
    reload,
  };
}
