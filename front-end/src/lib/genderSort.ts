// "¿El o la?" (spec 093). The rules live on the server (GenderSortRules.java): a word's article
// reaches the browser only when the player sorts that word (one request per sort), or for every
// word when the round ends (`reveal`). Shuffling, the countdown and "Repasar fallos" stay here —
// they change no judgement. The constants, `duplicateKey` and the row checks below mirror
// GenderSortRules for the teacher's form — keep them identical.
import { API_ORIGIN } from "@/lib/api";
import { checkWordText, fold, type ApiError } from "@/lib/guessWord";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const GENDER_SORT_MIN_WORDS = 10;
export const GENDER_SORT_MAX_WORDS = 60;
export const GENDER_SORT_TOPIC_MAX = 60;
export const GENDER_SORT_WORD_MAX = 30;
export const GENDER_SORT_HINT_MAX = 40;
export const GENDER_SORT_NOTE_MAX = 150;
/** Round lengths the player can choose, in minutes. */
export const DURATION_CHOICES = [1, 2, 3] as const;
/** How long the right article stays on screen after a mistake. */
export const MISTAKE_MS = 2000;

export type { ApiError };
export type Article = "EL" | "LA";

export interface GenderSortListItem {
  id: string;
  number: number;
  topic: string;
  wordCount: number;
}

/** A word as it flies in: never its article nor its note. */
export interface GenderSortCard {
  id: string;
  word: string;
  hint: string;
}

export interface GenderSortStart {
  id: string;
  number: number;
  total: number;
  topic: string;
  words: GenderSortCard[];
  version: string;
}

export interface SortResult {
  correct: boolean;
  article: Article;
  note: string;
}

export interface RevealedWord {
  id: string;
  article: Article;
  note: string;
}

export interface GenderSortWordInput {
  id?: string;
  word: string;
  article: Article;
  hint: string;
  note: string;
}

export interface GenderSortInput {
  topic: string;
  words: GenderSortWordInput[];
}

export interface AdminGenderSortSet {
  id: string;
  position: number;
  topic: string;
  wordCount: number;
  words: (GenderSortWordInput & { id: string })[];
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

const SETS = "/games/gender-sort/sets";

export const getGenderSortSets = () => apiCall<GenderSortListItem[]>(SETS);

export const startGenderSortSet = (id: string) =>
  apiCall<GenderSortStart>(`${SETS}/${encodeURIComponent(id)}`);

export const sortWord = (
  id: string,
  version: string,
  wordId: string,
  article: Article,
) =>
  apiCall<SortResult>(`${SETS}/${encodeURIComponent(id)}/sort`, {
    method: "POST",
    body: JSON.stringify({ version, wordId, article }),
  });

export const revealGenderSortSet = (id: string, version: string) =>
  apiCall<{ words: RevealedWord[] }>(
    `${SETS}/${encodeURIComponent(id)}/reveal`,
    {
      method: "POST",
      body: JSON.stringify({ version }),
    },
  );

// ---- Teacher --------------------------------------------------------------------------

const ADMIN = "/admin/games/gender-sort/sets";

export const adminListGenderSortSets = () =>
  apiCall<AdminGenderSortSet[]>(ADMIN);

export const adminGetGenderSortSet = (id: string) =>
  apiCall<AdminGenderSortSet>(`${ADMIN}/${id}`);

export const adminCreateGenderSortSet = (input: GenderSortInput) =>
  apiCall<AdminGenderSortSet>(ADMIN, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const adminUpdateGenderSortSet = (id: string, input: GenderSortInput) =>
  apiCall<AdminGenderSortSet>(`${ADMIN}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

/** Moves a set to a 1-based position (clamped); returns the whole list. */
export const adminMoveGenderSortSet = (id: string, position: number) =>
  apiCall<AdminGenderSortSet[]>(`${ADMIN}/${id}/position`, {
    method: "PUT",
    body: JSON.stringify({ position }),
  });

export const adminDeleteGenderSortSet = (id: string) =>
  apiCall<void>(`${ADMIN}/${id}`, { method: "DELETE" });

// ---- Round (client only) --------------------------------------------------------------

export const articleLabel = (a: Article) => (a === "EL" ? "el" : "la");

/**
 * A random order of `items` (Fisher–Yates). When `previous` holds the same items, and there are
 * at least 2 distinct ones, shuffles again until the order differs, so a replayed round never
 * starts in the same order.
 */
export function shuffle<T>(items: readonly T[], previous?: readonly T[]): T[] {
  const once = () => {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const same = (a: readonly T[], b: readonly T[]) =>
    a.length === b.length && a.every((x, i) => x === b[i]);
  const sameItems =
    previous !== undefined &&
    previous.length === items.length &&
    items.every((x) => previous.includes(x));
  let order = once();
  if (sameItems && new Set(items).size >= 2) {
    while (same(order, previous)) order = once();
  }
  return order;
}

// ---- Teacher's form (mirrors GenderSortRules.java) ------------------------------------

const collapse = (raw: string) => raw.trim().replace(/\s+/g, " ");
const foldText = (s: string) =>
  [...collapse(s).toUpperCase()].map(fold).join("");

/** Two words of a set may not share this key: accents and case ignored, Ñ ≠ N. */
export const duplicateKey = (word: string, hint: string) =>
  `${foldText(word)}|${foldText(hint)}`;

/** A word row being edited; `article` is null until the teacher chooses one. */
export interface GenderSortDraft {
  key: string;
  id?: string;
  word: string;
  article: Article | null;
  hint: string;
  note: string;
}

export type RowProblem =
  | "wordEmpty"
  | "wordChars"
  | "wordLength"
  | "wordEdges"
  | "article"
  | "hintLength"
  | "noteLength"
  | "duplicate";

export interface RowsCheck {
  /** Problems per row key. */
  rows: Record<string, RowProblem[]>;
  /** 1-based positions of the rows each row duplicates, per row key. */
  duplicates: Record<string, number[]>;
  /** Out of the 10–60 range. */
  countProblem: boolean;
  ok: boolean;
}

function wordProblem(raw: string): RowProblem | null {
  if (collapse(raw) === "") return "wordEmpty";
  const c = checkWordText(raw, 1, GENDER_SORT_WORD_MAX, 1);
  if (c.ok) return null;
  if (c.reason === "badChars" || c.reason === "letters") return "wordChars";
  if (c.reason === "length") return "wordLength";
  return "wordEdges";
}

/** Same checks as GenderSortRules.normalizeWords, per row. */
export function validateRows(rows: readonly GenderSortDraft[]): RowsCheck {
  const out: RowsCheck = {
    rows: {},
    duplicates: {},
    countProblem:
      rows.length < GENDER_SORT_MIN_WORDS ||
      rows.length > GENDER_SORT_MAX_WORDS,
    ok: true,
  };
  const byKey = new Map<string, number[]>();
  rows.forEach((r, i) => {
    const problems: RowProblem[] = [];
    const w = wordProblem(r.word);
    if (w) problems.push(w);
    if (!r.article) problems.push("article");
    if (collapse(r.hint).length > GENDER_SORT_HINT_MAX)
      problems.push("hintLength");
    if (collapse(r.note).length > GENDER_SORT_NOTE_MAX)
      problems.push("noteLength");
    out.rows[r.key] = problems;
    if (!w) {
      const k = duplicateKey(r.word, r.hint);
      byKey.set(k, [...(byKey.get(k) ?? []), i]);
    }
  });
  for (const idx of byKey.values()) {
    if (idx.length < 2) continue;
    for (const i of idx) {
      const r = rows[i];
      out.rows[r.key].push("duplicate");
      out.duplicates[r.key] = idx.filter((j) => j !== i).map((j) => j + 1);
    }
  }
  out.ok =
    !out.countProblem && Object.values(out.rows).every((p) => p.length === 0);
  return out;
}

export interface PastedWords {
  rows: { word: string; article: Article; hint: string }[];
  unrecognized: { line: number; text: string }[];
}

/**
 * Reads pasted lines "el mapa" / "La Mano" / "la cometa (juguete)": one word per non-empty line,
 * the article first (case ignored), an optional trailing "(…)" as the hint.
 */
export function parsePastedWords(text: string): PastedWords {
  const out: PastedWords = { rows: [], unrecognized: [] };
  text.split(/\r?\n/).forEach((raw, i) => {
    if (raw.trim() === "") return;
    const m = /^\s*(el|la)\s+(.+?)\s*$/i.exec(raw);
    if (!m) {
      out.unrecognized.push({ line: i + 1, text: raw.trim() });
      return;
    }
    let rest = m[2];
    let hint = "";
    const h = /^(.*?)\s*\(([^()]*)\)$/.exec(rest);
    if (h && h[1].trim() !== "") {
      rest = h[1];
      hint = collapse(h[2]);
    }
    out.rows.push({
      word: collapse(rest).toLowerCase(),
      article: m[1].toLowerCase() === "el" ? "EL" : "LA",
      hint,
    });
  });
  return out;
}
