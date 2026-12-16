import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  MISTAKE_MS,
  articleLabel,
  revealGenderSortSet,
  shuffle,
  sortWord,
  startGenderSortSet,
  type ApiError,
  type Article,
  type GenderSortCard,
  type GenderSortStart,
  type RevealedWord,
} from "@/lib/genderSort";
import { useCountdown } from "@/lib/useCountdown";

export type RoundPhase = "START" | "PLAYING" | "ENDING" | "FINISHED";
export type RoundError = "signedOut" | "gone" | "changed" | "network" | null;
export type SortOutcome = "RIGHT" | "WRONG";

/** The right article shown for a moment after a wrong sort. */
export interface Mistake {
  card: GenderSortCard;
  article: Article;
  note: string;
}

/** The last box a word was sorted into, for its right/wrong flash. */
export interface Flash {
  box: Article;
  correct: boolean;
  /** Changes on every sort, so the same box can flash twice in a row. */
  key: number;
}

function mapError(e: unknown): RoundError {
  const err = e as ApiError;
  if (err?.status === 401) return "signedOut";
  if (err?.status === 404) return "gone";
  if (err?.status === 409 && err.error === "GENDER_SORT_SET_CHANGED")
    return "changed";
  return "network";
}

/**
 * One round of "¿El o la?" (spec 093). The server judges each sort on its own and gives every
 * word's article only when the round ends (`reveal`); the order of the words, the countdown, the
 * pause after a mistake and "Repasar fallos" (a round of only the missed words) are all handled
 * here. Nothing is stored.
 */
export function useGenderSortRound(setId: string) {
  const { t } = useTranslation();
  const [start, setStart] = useState<GenderSortStart | null>(null);
  const [phase, setPhase] = useState<RoundPhase>("START");
  const [error, setError] = useState<RoundError>(null);
  const [minutes, setMinutes] = useState<number>(1);
  const [roundIds, setRoundIds] = useState<string[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, SortOutcome>>({});
  const [pending, setPending] = useState(false);
  const [mistake, setMistake] = useState<Mistake | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [usedSeconds, setUsedSeconds] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, RevealedWord> | null>(
    null,
  );
  const [revealFailed, setRevealFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [loadKey, setLoadKey] = useState(0);

  const startRef = useRef<GenderSortStart | null>(null);
  const phaseRef = useRef<RoundPhase>("START");
  const roundRef = useRef(0);
  const previousOrder = useRef<string[] | undefined>(undefined);
  const mistakeTimer = useRef<number | null>(null);
  const flashKey = useRef(0);
  const startedAt = useRef(0);

  const cards = useMemo(() => {
    const map = new Map<string, GenderSortCard>();
    for (const c of start?.words ?? []) map.set(c.id, c);
    return map;
  }, [start]);

  const goPhase = (p: RoundPhase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const stopMistakeTimer = () => {
    if (mistakeTimer.current !== null) {
      window.clearTimeout(mistakeTimer.current);
      mistakeTimer.current = null;
    }
  };

  useEffect(() => {
    let alive = true;
    stopMistakeTimer();
    roundRef.current++;
    startRef.current = null;
    previousOrder.current = undefined;
    setStart(null);
    goPhase("START");
    setError(null);
    setOrder([]);
    setIndex(0);
    setResults({});
    setPending(false);
    setMistake(null);
    setFlash(null);
    setDeadline(null);
    setRevealed(null);
    setRevealFailed(false);
    setAnnouncement("");
    startGenderSortSet(setId)
      .then((s) => {
        if (!alive) return;
        startRef.current = s;
        setStart(s);
        setRoundIds(s.words.map((w) => w.id));
      })
      .catch((e: unknown) => {
        if (alive) setError(mapError(e));
      });
    return () => {
      alive = false;
      stopMistakeTimer();
    };
  }, [setId, loadKey]);

  const wordText = useCallback(
    (id: string | undefined) => {
      const c = id ? cards.get(id) : undefined;
      if (!c) return "";
      return c.hint
        ? t("games.genderSort.sr.wordWithHint", { word: c.word, hint: c.hint })
        : t("games.genderSort.sr.word", { word: c.word });
    },
    [cards, t],
  );

  /** Starts a round over `roundIds` with the chosen number of minutes. */
  const begin = useCallback(() => {
    const s = startRef.current;
    if (!s || roundIds.length === 0) return;
    stopMistakeTimer();
    roundRef.current++;
    const o = shuffle(roundIds, previousOrder.current);
    previousOrder.current = o;
    setOrder(o);
    setIndex(0);
    setResults({});
    setPending(false);
    setMistake(null);
    setFlash(null);
    setError(null);
    setRevealed(null);
    setRevealFailed(false);
    setTimedOut(false);
    setUsedSeconds(0);
    startedAt.current = Date.now();
    setDeadline(Date.now() + minutes * 60_000);
    goPhase("PLAYING");
    setAnnouncement(wordText(o[0]));
  }, [roundIds, minutes, wordText]);

  const fetchReveal = useCallback(() => {
    const s = startRef.current;
    if (!s) return;
    const round = roundRef.current;
    setRevealFailed(false);
    revealGenderSortSet(s.id, s.version)
      .then((r) => {
        if (round !== roundRef.current) return;
        const map: Record<string, RevealedWord> = {};
        for (const w of r.words) map[w.id] = w;
        setRevealed(map);
        goPhase("FINISHED");
      })
      .catch((e: unknown) => {
        if (round !== roundRef.current) return;
        const err = mapError(e);
        if (err === "network") setRevealFailed(true);
        else setError(err);
      });
  }, []);

  /** Ends the round (every word sorted, or the time up) and asks for every article. */
  const endRound = useCallback(
    (byTimeout: boolean) => {
      if (phaseRef.current !== "PLAYING") return;
      stopMistakeTimer();
      goPhase("ENDING");
      setMistake(null);
      setPending(false);
      setDeadline(null);
      setTimedOut(byTimeout);
      setUsedSeconds(
        byTimeout
          ? minutes * 60
          : Math.min(
              minutes * 60,
              Math.round((Date.now() - startedAt.current) / 1000),
            ),
      );
      setAnnouncement(
        t(
          byTimeout ? "games.genderSort.sr.timeUp" : "games.genderSort.sr.over",
        ),
      );
      fetchReveal();
    },
    [minutes, t, fetchReveal],
  );

  const advance = useCallback(
    (from: number, prefix = "") => {
      const next = from + 1;
      if (next >= order.length) {
        endRound(false);
        return;
      }
      setIndex(next);
      setAnnouncement(`${prefix} ${wordText(order[next])}`.trim());
    },
    [order, endRound, wordText],
  );

  const continueAfterMistake = useCallback(() => {
    stopMistakeTimer();
    if (!mistake) return;
    setMistake(null);
    if (phaseRef.current === "PLAYING") advance(index);
  }, [mistake, advance, index]);

  // The mistake pause ends on its own after MISTAKE_MS (the latest callback, read through a ref).
  const continueRef = useRef(continueAfterMistake);
  useEffect(() => {
    continueRef.current = continueAfterMistake;
  }, [continueAfterMistake]);
  useEffect(() => {
    if (!mistake) return;
    mistakeTimer.current = window.setTimeout(
      () => continueRef.current(),
      MISTAKE_MS,
    );
    return stopMistakeTimer;
  }, [mistake]);

  const current = phase === "PLAYING" ? cards.get(order[index]) : undefined;
  const canSort = phase === "PLAYING" && !pending && !mistake && !!current;

  /** Sorts the word in play into `article`; ignored while a sort is pending or a mistake shown. */
  const sort = useCallback(
    (article: Article) => {
      const s = startRef.current;
      if (!s || !canSort || !current) return;
      const card = current;
      const at = index;
      const round = roundRef.current;
      setPending(true);
      setError(null);
      sortWord(s.id, s.version, card.id, article)
        .then((r) => {
          if (round !== roundRef.current || phaseRef.current !== "PLAYING")
            return;
          setResults((prev) => ({
            ...prev,
            [card.id]: r.correct ? "RIGHT" : "WRONG",
          }));
          setFlash({
            box: article,
            correct: r.correct,
            key: ++flashKey.current,
          });
          setPending(false);
          const answer = `${articleLabel(r.article)} ${card.word}`;
          if (r.correct) {
            advance(at, t("games.genderSort.sr.right"));
          } else if (at + 1 >= order.length) {
            setAnnouncement(t("games.genderSort.sr.wrong", { answer }));
            endRound(false);
          } else {
            setMistake({ card, article: r.article, note: r.note });
            setAnnouncement(
              [t("games.genderSort.sr.wrong", { answer }), r.note]
                .filter(Boolean)
                .join(". "),
            );
          }
        })
        .catch((e: unknown) => {
          if (round !== roundRef.current) return;
          setPending(false);
          // A network error only blocks this sort: the word stays in play.
          setError(mapError(e));
        });
    },
    [canSort, current, index, order.length, advance, endRound, t],
  );

  const onExpire = useCallback(() => endRound(true), [endRound]);
  const secondsLeft = useCountdown(
    phase === "PLAYING" ? deadline : null,
    onExpire,
  );

  const missedIds = useMemo(
    () => roundIds.filter((id) => results[id] !== "RIGHT"),
    [roundIds, results],
  );

  /** The whole set again, from its start screen. */
  const playAgain = useCallback(() => {
    const s = startRef.current;
    if (!s) return;
    stopMistakeTimer();
    roundRef.current++;
    setRoundIds(s.words.map((w) => w.id));
    goPhase("START");
    setAnnouncement("");
  }, []);

  /** Only the words that were wrong or not sorted, from the start screen. */
  const reviewMistakes = useCallback(() => {
    if (missedIds.length === 0) return;
    stopMistakeTimer();
    roundRef.current++;
    setRoundIds(missedIds);
    goPhase("START");
    setAnnouncement("");
  }, [missedIds]);

  /** Reloads the set (after it changed) and goes back to its start screen. */
  const reload = useCallback(() => setLoadKey((k) => k + 1), []);

  const right = Object.values(results).filter((r) => r === "RIGHT").length;
  const wrong = Object.values(results).filter((r) => r === "WRONG").length;

  return {
    start,
    phase,
    error,
    minutes,
    setMinutes,
    roundIds,
    order,
    cards,
    current,
    canSort,
    pending,
    mistake,
    flash,
    results,
    right,
    wrong,
    left: phase === "PLAYING" ? order.length - index : 0,
    secondsLeft,
    usedSeconds,
    timedOut,
    revealed,
    revealFailed,
    missedIds,
    announcement,
    begin,
    sort,
    continueAfterMistake,
    retryReveal: fetchReveal,
    playAgain,
    reviewMistakes,
    reload,
  };
}
