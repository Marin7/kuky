// "Adivina la palabra" (specs/091-guess-word-game). The rules live on the server
// (GuessWordRules.java): the browser never gets the word before a round has ended, so it
// only sends the round's move history and renders what comes back. The constants and
// `normalizeGuessWord` below mirror GuessWordRules for the teacher's form — keep them identical.
import { API_ORIGIN } from "@/lib/api";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const MAX_LIVES = 6;
export const GUESS_WORD_MIN = 2;
export const GUESS_WORD_MAX = 30;
export const GUESS_WORD_MIN_LETTERS = 2;
export const GUESS_WORD_DESCRIPTION_MAX = 300;
export const SOLVE_ANSWER_MAX = 60;
/** The 27 letters of the Spanish alphabet. */
export const ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
const ACCENTED = "ÁÉÍÓÚÜ";
/** Keyboard rows, Ñ after L as on a Spanish keyboard. */
export const KEYBOARD_ROWS = ["QWERTYUIOP", "ASDFGHJKLÑ", "ZXCVBNM"] as const;

export interface ApiError {
  status: number;
  error: string;
  message: string;
}

export type TileKind = "LETTER" | "SPACE" | "HYPHEN";
export interface Tile {
  kind: TileKind;
  /** null while the letter is hidden (and for separators). */
  char: string | null;
}

export interface GuessWordListItem {
  id: string;
  number: number;
  letterCount: number;
}

export interface GuessWordStart {
  id: string;
  number: number;
  total: number;
  description: string;
  tiles: Tile[];
  maxLives: number;
  /** Identifies this version of the word; sent back with every move. */
  version: string;
}

export type Move = { letter: string } | { word: string };
export type RoundStatus = "PLAYING" | "WON" | "LOST";

export interface LastMove {
  type: "LETTER" | "WORD" | "IGNORED";
  letter?: string;
  occurrences?: number;
  correct?: boolean;
}

export interface RoundState {
  status: RoundStatus;
  tiles: Tile[];
  /** Only when the round has ended: true where the player found the letter. */
  found?: boolean[];
  /** Only when the round has ended. */
  word?: string;
  tried: { letter: string; correct: boolean }[];
  wrongWords: string[];
  livesLeft: number;
  maxLives: number;
  lastMove?: LastMove;
}

export interface AdminGuessWord {
  id: string;
  position: number;
  word: string;
  description: string;
  letterCount: number;
  updatedAt: string;
}

export interface GuessWordInput {
  word: string;
  description: string;
}

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw { status: res.status, ...data } as ApiError;
  }
  return data as T;
}

// ---- Player ---------------------------------------------------------------------------

export const getGuessWords = () =>
  apiCall<GuessWordListItem[]>("/games/guess-word/words");

export const startGuessWord = (id: string) =>
  apiCall<GuessWordStart>(`/games/guess-word/words/${encodeURIComponent(id)}`);

export const playGuessWord = (id: string, version: string, moves: Move[]) =>
  apiCall<RoundState>(
    `/games/guess-word/words/${encodeURIComponent(id)}/play`,
    { method: "POST", body: JSON.stringify({ version, moves }) },
  );

// ---- Teacher --------------------------------------------------------------------------

const ADMIN = "/admin/games/guess-word/words";

export const adminListGuessWords = () => apiCall<AdminGuessWord[]>(ADMIN);

export const adminCreateGuessWord = (input: GuessWordInput) =>
  apiCall<AdminGuessWord>(ADMIN, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const adminUpdateGuessWord = (id: string, input: GuessWordInput) =>
  apiCall<AdminGuessWord>(`${ADMIN}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

/** Moves a word to a 1-based position (clamped); returns the whole list. */
export const adminMoveGuessWord = (id: string, position: number) =>
  apiCall<AdminGuessWord[]>(`${ADMIN}/${id}/position`, {
    method: "PUT",
    body: JSON.stringify({ position }),
  });

export const adminDeleteGuessWord = (id: string) =>
  apiCall<void>(`${ADMIN}/${id}`, { method: "DELETE" });

// ---- Rules mirrored from GuessWordRules.java ------------------------------------------

const isSeparator = (c: string) => c === " " || c === "-";
const isWordLetter = (upper: string) =>
  ALPHABET.includes(upper) || ACCENTED.includes(upper);

/** Accented vowels to their base letter; Ñ is kept. */
export function fold(c: string): string {
  switch (c) {
    case "Á":
      return "A";
    case "É":
      return "E";
    case "Í":
      return "I";
    case "Ó":
      return "O";
    case "Ú":
    case "Ü":
      return "U";
    default:
      return c;
  }
}

const collapse = (raw: string) => raw.trim().replace(/\s+/g, " ");

function badChars(s: string): string[] {
  const bad: string[] = [];
  for (const c of s) {
    if (!isSeparator(c) && !isWordLetter(c.toUpperCase()) && !bad.includes(c))
      bad.push(c);
  }
  return bad;
}

export function letterCount(word: string): number {
  let n = 0;
  for (const c of word) if (!isSeparator(c)) n++;
  return n;
}

export type WordCheck =
  | { ok: true; value: string }
  | {
      ok: false;
      reason: "badChars" | "length" | "letters" | "edges" | "separators";
      badChars?: string[];
    };

/** Same rules as GuessWordRules.normalizeWord. */
export function normalizeGuessWord(raw: string): WordCheck {
  return checkWordText(
    raw,
    GUESS_WORD_MIN,
    GUESS_WORD_MAX,
    GUESS_WORD_MIN_LETTERS,
  );
}

/** Same rules as GameText.normalizeWordText (shared by the word games). */
export function checkWordText(
  raw: string,
  min: number,
  max: number,
  minLetters: number,
): WordCheck {
  const s = collapse(raw);
  const bad = badChars(s);
  if (bad.length) return { ok: false, reason: "badChars", badChars: bad };
  if (s.length < min || s.length > max) return { ok: false, reason: "length" };
  if (letterCount(s) < minLetters) return { ok: false, reason: "letters" };
  if (isSeparator(s[0]) || isSeparator(s[s.length - 1]))
    return { ok: false, reason: "edges" };
  for (let i = 1; i < s.length; i++) {
    if (isSeparator(s[i]) && isSeparator(s[i - 1]))
      return { ok: false, reason: "separators" };
  }
  return { ok: true, value: s.toUpperCase() };
}

/** A Resolver answer the server would accept (letters, spaces, hyphens; 1–60). */
export function isValidSolveAnswer(raw: string): boolean {
  const s = collapse(raw);
  return (
    s.length > 0 && s.length <= SOLVE_ANSWER_MAX && badChars(s).length === 0
  );
}

/** Folded key of an answer, to recognise a repeated wrong answer locally. */
export const answerKey = (raw: string) =>
  [...collapse(raw).toUpperCase()].map(fold).join("");

/** The guessed letter for a key press, or null when the key is not a letter. */
export function keyToLetter(key: string): string | null {
  if (key.length !== 1) return null;
  const c = fold(key.toUpperCase());
  return ALPHABET.includes(c) ? c : null;
}
