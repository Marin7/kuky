import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  answerKey,
  isValidSolveAnswer,
  playGuessWord,
  startGuessWord,
  type ApiError,
  type GuessWordStart,
  type Move,
  type RoundState,
} from "@/lib/guessWord";

export type RoundError = "signedOut" | "gone" | "changed" | "network" | null;
export type SolveResult = "sent" | "invalid" | "repeat";

function initialRound(start: GuessWordStart): RoundState {
  return {
    status: "PLAYING",
    tiles: start.tiles,
    tried: [],
    wrongWords: [],
    livesLeft: start.maxLives,
    maxLives: start.maxLives,
  };
}

/**
 * One round of "Adivina la palabra". The server is the referee: every move sends the round's
 * whole history and the state comes back (the word only once the round has ended). Requests are
 * serialized; already-tried letters and repeated wrong answers never reach the server.
 */
export function useGuessWordRound(wordId: string) {
  const { t } = useTranslation();
  const [start, setStart] = useState<GuessWordStart | null>(null);
  const [round, setRound] = useState<RoundState | null>(null);
  const [error, setError] = useState<RoundError>(null);
  const [announcement, setAnnouncement] = useState("");
  const [loadKey, setLoadKey] = useState(0);
  const moves = useRef<Move[]>([]);
  /** Mirror of `moves` for rendering (keys disable as soon as they are pressed). */
  const [sentMoves, setSentMoves] = useState<Move[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const startRef = useRef<GuessWordStart | null>(null);

  useEffect(() => {
    let alive = true;
    moves.current = [];
    setSentMoves([]);
    setStart(null);
    setRound(null);
    setError(null);
    setAnnouncement("");
    startGuessWord(wordId)
      .then((s) => {
        if (!alive) return;
        startRef.current = s;
        setStart(s);
        setRound(initialRound(s));
      })
      .catch((e: ApiError) => {
        if (!alive) return;
        setError(
          e?.status === 401
            ? "signedOut"
            : e?.status === 404
              ? "gone"
              : "network",
        );
      });
    return () => {
      alive = false;
    };
  }, [wordId, loadKey]);

  const announce = useCallback(
    (st: RoundState) => {
      if (st.status === "WON" && st.word) {
        setAnnouncement(t("games.guessWord.announce.won", { word: st.word }));
        return;
      }
      if (st.status === "LOST" && st.word) {
        setAnnouncement(t("games.guessWord.announce.lost", { word: st.word }));
        return;
      }
      const lm = st.lastMove;
      if (!lm || lm.type === "IGNORED") return;
      if (lm.type === "LETTER" && lm.letter) {
        setAnnouncement(
          lm.occurrences
            ? t("games.guessWord.announce.hit", {
                letter: lm.letter,
                count: lm.occurrences,
              })
            : t("games.guessWord.announce.miss", {
                letter: lm.letter,
                count: st.livesLeft,
              }),
        );
      } else if (lm.type === "WORD" && !lm.correct) {
        setAnnouncement(
          t("games.guessWord.announce.wrongWord", { count: st.livesLeft }),
        );
      }
    },
    [t],
  );

  const send = useCallback(
    (move: Move) => {
      moves.current = [...moves.current, move];
      setSentMoves(moves.current);
      const history = moves.current;
      queue.current = queue.current.then(async () => {
        const s = startRef.current;
        if (!s) return;
        try {
          const st = await playGuessWord(s.id, s.version, history);
          setRound(st);
          announce(st);
          setError(null);
        } catch (e) {
          const err = e as ApiError;
          if (err?.status === 401) setError("signedOut");
          else if (err?.status === 404) setError("gone");
          else if (err?.status === 409 && err.error === "GUESS_WORD_CHANGED")
            setError("changed");
          else {
            // Let the player try the same move again.
            moves.current = moves.current.filter((m) => m !== move);
            setSentMoves(moves.current);
            setError("network");
          }
        }
      });
    },
    [announce],
  );

  const playing =
    round?.status === "PLAYING" && !error?.match(/signedOut|gone|changed/);

  const guessLetter = useCallback(
    (letter: string) => {
      if (!round || round.status !== "PLAYING" || !playing) return;
      const already =
        round.tried.some((x) => x.letter === letter) ||
        moves.current.some((m) => "letter" in m && m.letter === letter);
      if (already) return;
      send({ letter });
    },
    [round, playing, send],
  );

  const solve = useCallback(
    (text: string): SolveResult => {
      if (!isValidSolveAnswer(text)) return "invalid";
      const key = answerKey(text);
      const repeat =
        round?.wrongWords.some((w) => answerKey(w) === key) ||
        moves.current.some((m) => "word" in m && answerKey(m.word) === key);
      if (repeat) return "repeat";
      if (round?.status === "PLAYING" && playing) send({ word: text.trim() });
      return "sent";
    },
    [round, playing, send],
  );

  const restart = useCallback(() => {
    queue.current = Promise.resolve();
    setLoadKey((k) => k + 1);
  }, []);

  /** Letters sent but not answered yet count as tried, so the key is disabled at once. */
  const pendingLetters = sentMoves
    .filter((m): m is { letter: string } => "letter" in m)
    .map((m) => m.letter)
    .filter((l) => !round?.tried.some((x) => x.letter === l));

  return {
    start,
    round,
    error,
    announcement,
    pendingLetters,
    guessLetter,
    solve,
    restart,
  };
}
