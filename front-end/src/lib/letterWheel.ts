// "La rueda de letras" (spec 092). The rules live on the server (LetterWheelRules.java): the
// browser never gets a word before its letter is answered wrong or the game has ended, so it only
// sends the game's answer history and renders what comes back. Passing and the timer stay here —
// they change no judgement. A RIGHT answer may only have been close (one typo, or singular/plural);
// the server says so with `close`/`closeTo` and the page shows "¡Casi!" with the spelling. The constants, `matchKey`, `wordFitsLetter` and `checkLetterRow`
// below mirror LetterWheelRules for the teacher's form — keep them identical.
import { API_ORIGIN } from "@/lib/api";
import {
  ALPHABET,
  checkWordText,
  fold,
  type ApiError,
  type WordCheck,
} from "@/lib/guessWord";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const WHEEL_MIN_LETTERS = 10;
export const WHEEL_MAX_LETTERS = 27;
export const WHEEL_TOPIC_MAX = 60;
export const WHEEL_WORD_MAX = 30;
export const WHEEL_CLUE_MAX = 200;
export const WHEEL_ANSWER_MAX = 60;
/** Other accepted answers per letter, besides the main word. */
export const WHEEL_ALTERNATIVES_MAX = 4;
/** Durations the player may choose before a game, in seconds (no timer is the default). */
export const TIMER_CHOICES = [180, 300, 600] as const;
/** How long the right word stays on screen after a wrong answer. */
export const REVEAL_MS = 3000;

export { ALPHABET };
export type { ApiError };

export type WheelMode = "STARTS" | "CONTAINS";
export type LetterState = "PENDING" | "RIGHT" | "WRONG";
/** Why an answer that was not exactly right still counted ("¡Casi!"). */
export type CloseKind = "TYPO" | "PLURAL";

export interface LetterWheelListItem {
  id: string;
  number: number;
  topic: string;
  letterCount: number;
}

export interface WheelClue {
  letter: string;
  mode: WheelMode;
  clue: string;
}

export interface LetterWheelStart {
  id: string;
  number: number;
  total: number;
  topic: string;
  letters: WheelClue[];
  /** Identifies this version of the wheel; sent back with every answer. */
  version: string;
}

export interface WheelAnswer {
  letter: string;
  answer: string;
}

export interface WheelLetterState {
  letter: string;
  state: LetterState;
  /** On a WRONG letter while playing, and on every letter once finished. */
  word?: string;
  /** Once finished, on answered letters: what the player typed. */
  given?: string;
  /** Once finished, on letters that have some: the other accepted answers. */
  alternatives?: string[];
  /** On a RIGHT letter whose answer was only close: why, and the accepted word it was close to. */
  close?: CloseKind;
  closeTo?: string;
}

export interface WheelState {
  status: "PLAYING" | "FINISHED";
  letters: WheelLetterState[];
  right: number;
  wrong: number;
  pending: number;
}

export interface WheelLetterInput {
  letter: string;
  mode: WheelMode;
  word: string;
  clue: string;
  /** Other accepted answers besides `word` (the server answers with `[]` when none). */
  alternatives?: string[];
}

/**
 * A row of the teacher form: like {@link WheelLetterInput}, but the other accepted answers are
 * the raw text of one field, separated by commas (a word can never contain a comma).
 */
export interface WheelLetterDraft {
  letter: string;
  mode: WheelMode;
  word: string;
  clue: string;
  others: string;
}

export interface LetterWheelInput {
  topic: string;
  letters: WheelLetterInput[];
}

export interface AdminLetterWheel {
  id: string;
  position: number;
  topic: string;
  letterCount: number;
  letters: WheelLetterInput[];
  updatedAt: string;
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

const WHEELS = "/games/letter-wheel/wheels";

export const getLetterWheels = () => apiCall<LetterWheelListItem[]>(WHEELS);

export const startLetterWheel = (id: string) =>
  apiCall<LetterWheelStart>(`${WHEELS}/${encodeURIComponent(id)}`);

export const playLetterWheel = (
  id: string,
  version: string,
  answers: WheelAnswer[],
  end: boolean,
) =>
  apiCall<WheelState>(`${WHEELS}/${encodeURIComponent(id)}/play`, {
    method: "POST",
    body: JSON.stringify({ version, answers, end }),
  });

// ---- Teacher --------------------------------------------------------------------------

const ADMIN = "/admin/games/letter-wheel/wheels";

export const adminListLetterWheels = () => apiCall<AdminLetterWheel[]>(ADMIN);

export const adminGetLetterWheel = (id: string) =>
  apiCall<AdminLetterWheel>(`${ADMIN}/${id}`);

export const adminCreateLetterWheel = (input: LetterWheelInput) =>
  apiCall<AdminLetterWheel>(ADMIN, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const adminUpdateLetterWheel = (id: string, input: LetterWheelInput) =>
  apiCall<AdminLetterWheel>(`${ADMIN}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

/** Moves a wheel to a 1-based position (clamped); returns the whole list. */
export const adminMoveLetterWheel = (id: string, position: number) =>
  apiCall<AdminLetterWheel[]>(`${ADMIN}/${id}/position`, {
    method: "PUT",
    body: JSON.stringify({ position }),
  });

export const adminDeleteLetterWheel = (id: string) =>
  apiCall<void>(`${ADMIN}/${id}`, { method: "DELETE" });

// ---- Game flow (client only) ----------------------------------------------------------

/**
 * The next letter to ask: the first PENDING letter after `current` in wheel order, wrapping
 * round; `current` itself when it is the only one pending; null when none is.
 */
export function nextPending(
  order: readonly string[],
  states: Readonly<Record<string, LetterState>>,
  current: string,
): string | null {
  const start = order.indexOf(current);
  for (let step = 1; step <= order.length; step++) {
    const letter = order[(start + step + order.length) % order.length];
    if (states[letter] === "PENDING") return letter;
  }
  return null;
}

// ---- Rules mirrored from LetterWheelRules.java ----------------------------------------

/** Upper-case, whitespace collapsed, accents folded (Ñ kept). */
export const matchKey = (s: string) =>
  [...s.trim().replace(/\s+/g, " ").toUpperCase()].map(fold).join("");

/** Whether `word` starts with / contains `letter` (accents ignored, Ñ ≠ N). */
export function wordFitsLetter(
  word: string,
  letter: string,
  mode: WheelMode,
): boolean {
  const key = matchKey(word);
  if (!key) return false;
  return mode === "CONTAINS" ? key.includes(letter) : key[0] === letter;
}

export type RowProblem =
  | { kind: "missingWord" }
  | { kind: "missingClue" }
  | { kind: "word"; check: Exclude<WordCheck, { ok: true }> }
  | { kind: "clueTooLong" }
  | { kind: "noFit"; mode: WheelMode }
  | { kind: "other"; word: string; check: Exclude<WordCheck, { ok: true }> }
  | { kind: "otherNoFit"; word: string; mode: WheelMode }
  | { kind: "tooManyOthers" };

/** The entries of the "other answers" field: split on commas, blanks skipped. */
export const splitOthers = (text: string) =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const toDraft = (row: WheelLetterInput): WheelLetterDraft => ({
  letter: row.letter,
  mode: row.mode,
  word: row.word,
  clue: row.clue,
  others: (row.alternatives ?? []).join(", "),
});

export const fromDraft = (row: WheelLetterDraft): WheelLetterInput => ({
  letter: row.letter,
  mode: row.mode,
  word: row.word,
  clue: row.clue,
  alternatives: splitOthers(row.others),
});

/** A letter row is either completely empty (not in play) or completely filled. */
export const isRowEmpty = (row: WheelLetterDraft) =>
  !row.word.trim() && !row.clue.trim() && !row.others.trim();

/** What is wrong with a filled row, or null when it is fine (or empty). */
export function checkLetterRow(row: WheelLetterDraft): RowProblem | null {
  if (isRowEmpty(row)) return null;
  if (!row.word.trim()) return { kind: "missingWord" };
  if (!row.clue.trim()) return { kind: "missingClue" };
  const check = checkWordText(row.word, 1, WHEEL_WORD_MAX, 1);
  if (!check.ok) return { kind: "word", check };
  if (row.clue.trim().replace(/\s+/g, " ").length > WHEEL_CLUE_MAX)
    return { kind: "clueTooLong" };
  if (!wordFitsLetter(check.value, row.letter, row.mode))
    return { kind: "noFit", mode: row.mode };
  // Mirrors normalizeAlternatives: duplicates (of the word or each other) are dropped, not errors.
  const keys = new Set([matchKey(check.value)]);
  for (const other of splitOthers(row.others)) {
    const c = checkWordText(other, 1, WHEEL_WORD_MAX, 1);
    if (!c.ok) return { kind: "other", word: other, check: c };
    if (!wordFitsLetter(c.value, row.letter, row.mode))
      return { kind: "otherNoFit", word: c.value, mode: row.mode };
    keys.add(matchKey(c.value));
  }
  if (keys.size - 1 > WHEEL_ALTERNATIVES_MAX) return { kind: "tooManyOthers" };
  return null;
}

export const filledCount = (rows: readonly WheelLetterDraft[]) =>
  rows.filter((r) => !isRowEmpty(r)).length;
