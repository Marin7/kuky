// The two-box sorting game: "¿El o la?" (spec 093) and "¿Ser o estar?" (spec 094), one game with a
// `kind` per set. The rules live on the server (ChoiceSortRules.java): an item's choice reaches the
// browser only when the player sorts that item (one request per sort), or for every item when the
// round ends (`reveal`). Shuffling, the countdown and "Repasar fallos" stay here — they change no
// judgement. The limits, `duplicateKey`, `normalizeGapSentence` and the row checks below mirror
// ChoiceSortRules / GameText for the teacher's form — keep them identical.
import { API_ORIGIN } from "@/lib/api";
import { checkWordText, fold, type ApiError } from "@/lib/guessWord";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const CHOICE_SORT_MIN_ITEMS = 10;
export const CHOICE_SORT_MAX_ITEMS = 60;
export const CHOICE_SORT_TOPIC_MAX = 60;
export const CHOICE_SORT_WORD_MAX = 30;
export const CHOICE_SORT_SENTENCE_MAX = 120;
export const CHOICE_SORT_HINT_MAX = 40;
export const CHOICE_SORT_NOTE_MAX = 150;
export const CHOICE_SORT_FORM_MAX = 30;
export const GAP = "___";
/** Round lengths the player can choose, in minutes. */
export const DURATION_CHOICES = [1, 2, 3] as const;
/** How long the right answer stays on screen after a mistake. */
export const MISTAKE_MS = 2000;

export type { ApiError };
export type SortKind = "GENDER" | "SER_ESTAR";
export type Choice = "EL" | "LA" | "SER" | "ESTAR";
export type ItemFormat = "WORD" | "GAP_SENTENCE";

export interface KindConfig {
  /** Path segment of the API. */
  apiSlug: "gender" | "ser-estar";
  /** Path segment of the learner pages (`/juegos/<routeSlug>`). */
  routeSlug: "el-o-la" | "ser-o-estar";
  /** The two answers in box order (left, right). */
  choices: readonly [Choice, Choice];
  /** How each answer is written; the same in every site language. */
  labels: Partial<Record<Choice, string>>;
  /** Keyboard keys of each box, as `KeyboardEvent.key` lower-cased. */
  keys: Partial<Record<Choice, readonly string[]>>;
  format: ItemFormat;
  /** Key of this kind's strings under `games.*` and `admin.games.*`. */
  i18nKey: "genderSort" | "serEstar";
  /** Box colours (never the only cue: each box is labelled). */
  boxClass: Partial<Record<Choice, string>>;
  /** Selected-state colours of the teacher's radio buttons. */
  radioClass: Partial<Record<Choice, string>>;
}

/**
 * A new kind (e.g. por/para) is one entry here, plus the back-end `SortKind` constant, a migration
 * widening the kind check, i18n strings, two thin route files and a catalog entry.
 */
export const SORT_KINDS: Record<SortKind, KindConfig> = {
  GENDER: {
    apiSlug: "gender",
    routeSlug: "el-o-la",
    choices: ["EL", "LA"],
    labels: { EL: "el", LA: "la" },
    keys: { EL: ["arrowleft", "e"], LA: ["arrowright", "l"] },
    format: "WORD",
    i18nKey: "genderSort",
    boxClass: {
      EL: "border-sky-400 bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-100",
      LA: "border-pink-400 bg-pink-50 text-pink-900 dark:bg-pink-950/40 dark:text-pink-100",
    },
    radioClass: {
      EL: "border-sky-500 bg-sky-500 text-white",
      LA: "border-pink-500 bg-pink-500 text-white",
    },
  },
  SER_ESTAR: {
    apiSlug: "ser-estar",
    routeSlug: "ser-o-estar",
    choices: ["SER", "ESTAR"],
    labels: { SER: "ser", ESTAR: "estar" },
    keys: { SER: ["arrowleft", "s"], ESTAR: ["arrowright", "e"] },
    format: "GAP_SENTENCE",
    i18nKey: "serEstar",
    boxClass: {
      SER: "border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100",
      ESTAR:
        "border-teal-400 bg-teal-50 text-teal-900 dark:bg-teal-950/40 dark:text-teal-100",
    },
    radioClass: {
      SER: "border-amber-600 bg-amber-600 text-white",
      ESTAR: "border-teal-600 bg-teal-600 text-white",
    },
  },
};

export const choiceLabel = (kind: SortKind, choice: Choice) =>
  SORT_KINDS[kind].labels[choice] ?? "";

/** What a box says for this item: its conjugated verb, else the article or infinitive. */
export const boxText = (
  kind: SortKind,
  choice: Choice,
  card?: Pick<ChoiceSortCard, "serForm" | "estarForm">,
) =>
  (choice === "SER"
    ? card?.serForm
    : choice === "ESTAR"
      ? card?.estarForm
      : "") || choiceLabel(kind, choice);

/**
 * The item with its answer, split around the answer so it can be highlighted. A sentence is filled
 * with its conjugated `form` ("está"), a noun gets its article.
 */
export function completeItem(
  kind: SortKind,
  text: string,
  choice: Choice,
  form = "",
) {
  const label = form || choiceLabel(kind, choice);
  if (SORT_KINDS[kind].format === "WORD") {
    return { before: "", label, after: ` ${text}` };
  }
  const at = text.indexOf(GAP);
  return at < 0
    ? { before: `${text} `, label, after: "" }
    : {
        before: text.slice(0, at),
        label,
        after: text.slice(at + GAP.length),
      };
}

export const completedText = (
  kind: SortKind,
  text: string,
  choice: Choice,
  form = "",
) => {
  const c = completeItem(kind, text, choice, form);
  return `${c.before}${c.label}${c.after}`;
};

export interface ChoiceSortListItem {
  id: string;
  number: number;
  topic: string;
  itemCount: number;
}

/** An item as it flies in: never its choice nor its note. */
export interface ChoiceSortCard {
  id: string;
  text: string;
  hint: string;
  /** The two verbs a sentence offers ("es", "está"); "" for a noun. */
  serForm: string;
  estarForm: string;
}

export interface ChoiceSortStart {
  id: string;
  kind: SortKind;
  number: number;
  total: number;
  topic: string;
  items: ChoiceSortCard[];
  version: string;
}

export interface SortResult {
  correct: boolean;
  choice: Choice;
  note: string;
  /** The conjugated verb of a sentence; "" for a noun. */
  form: string;
}

export interface RevealedItem {
  id: string;
  choice: Choice;
  note: string;
  form: string;
}

export interface ChoiceSortItemInput {
  id?: string;
  text: string;
  choice: Choice;
  hint: string;
  note: string;
  /** The two verbs a sentence offers; "" for a noun. */
  serForm: string;
  estarForm: string;
}

export interface ChoiceSortInput {
  topic: string;
  items: ChoiceSortItemInput[];
}

export interface AdminChoiceSortSet {
  id: string;
  kind: SortKind;
  position: number;
  topic: string;
  itemCount: number;
  items: (ChoiceSortItemInput & { id: string })[];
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

const sets = (kind: SortKind) =>
  `/games/choice-sort/${SORT_KINDS[kind].apiSlug}/sets`;
const setPath = (kind: SortKind, id: string) =>
  `${sets(kind)}/${encodeURIComponent(id)}`;

export const getChoiceSortSets = (kind: SortKind) =>
  apiCall<ChoiceSortListItem[]>(sets(kind));

export const startChoiceSortSet = (kind: SortKind, id: string) =>
  apiCall<ChoiceSortStart>(setPath(kind, id));

export const sortItem = (
  kind: SortKind,
  id: string,
  version: string,
  itemId: string,
  choice: Choice,
) =>
  apiCall<SortResult>(`${setPath(kind, id)}/sort`, {
    method: "POST",
    body: JSON.stringify({ version, itemId, choice }),
  });

export const revealChoiceSortSet = (
  kind: SortKind,
  id: string,
  version: string,
) =>
  apiCall<{ items: RevealedItem[] }>(`${setPath(kind, id)}/reveal`, {
    method: "POST",
    body: JSON.stringify({ version }),
  });

// ---- Teacher --------------------------------------------------------------------------

const adminSets = (kind: SortKind) =>
  `/admin/games/choice-sort/${SORT_KINDS[kind].apiSlug}/sets`;

export const adminListChoiceSortSets = (kind: SortKind) =>
  apiCall<AdminChoiceSortSet[]>(adminSets(kind));

export const adminGetChoiceSortSet = (kind: SortKind, id: string) =>
  apiCall<AdminChoiceSortSet>(`${adminSets(kind)}/${id}`);

export const adminCreateChoiceSortSet = (
  kind: SortKind,
  input: ChoiceSortInput,
) =>
  apiCall<AdminChoiceSortSet>(adminSets(kind), {
    method: "POST",
    body: JSON.stringify(input),
  });

export const adminUpdateChoiceSortSet = (
  kind: SortKind,
  id: string,
  input: ChoiceSortInput,
) =>
  apiCall<AdminChoiceSortSet>(`${adminSets(kind)}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

/** Moves a set to a 1-based position (clamped) within its kind; returns the kind's list. */
export const adminMoveChoiceSortSet = (
  kind: SortKind,
  id: string,
  position: number,
) =>
  apiCall<AdminChoiceSortSet[]>(`${adminSets(kind)}/${id}/position`, {
    method: "PUT",
    body: JSON.stringify({ position }),
  });

export const adminDeleteChoiceSortSet = (kind: SortKind, id: string) =>
  apiCall<void>(`${adminSets(kind)}/${id}`, { method: "DELETE" });

// ---- Round (client only) --------------------------------------------------------------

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

// ---- Teacher's form (mirrors ChoiceSortRules.java / GameText.java) --------------------

const collapse = (raw: string) => raw.trim().replace(/\s+/g, " ");
const foldText = (s: string) =>
  [...collapse(s).toUpperCase()].map(fold).join("");

/** Two items of a set may not share this key: accents and case ignored, Ñ ≠ N. */
export const duplicateKey = (text: string, hint: string) =>
  `${foldText(text)}|${foldText(hint)}`;

export type GapProblem =
  | "textEmpty"
  | "gapMissing"
  | "gapMany"
  | "gapStray"
  | "gapNoLetters";

/** Mirrors `GameText.normalizeGapSentence`, without the length check (see {@link validateRows}). */
export function normalizeGapSentence(
  raw: string,
): { ok: true; text: string } | { ok: false; problem: GapProblem } {
  const text = collapse(raw.replace(/\p{Cc}/gu, " ")).replace(/_{3,}/g, GAP);
  if (text === "") return { ok: false, problem: "textEmpty" };
  const gaps = text.split(GAP).length - 1;
  if (gaps === 0) return { ok: false, problem: "gapMissing" };
  if (gaps > 1) return { ok: false, problem: "gapMany" };
  const rest = text.replace(GAP, " ");
  if (rest.includes("_")) return { ok: false, problem: "gapStray" };
  if (!/\p{L}/u.test(rest)) return { ok: false, problem: "gapNoLetters" };
  return { ok: true, text };
}

/** An item row being edited; `choice` is null until the teacher chooses one. */
export interface ChoiceSortDraft {
  key: string;
  id?: string;
  text: string;
  choice: Choice | null;
  hint: string;
  note: string;
  serForm: string;
  estarForm: string;
}

export type RowProblem =
  | GapProblem
  | "textChars"
  | "textLength"
  | "textEdges"
  | "choice"
  | "hintLength"
  | "noteLength"
  | "formEmpty"
  | "formChars"
  | "formLength"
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

function textProblem(kind: SortKind, raw: string): RowProblem | null {
  if (SORT_KINDS[kind].format === "GAP_SENTENCE") {
    const g = normalizeGapSentence(raw);
    if (!g.ok) return g.problem;
    return g.text.length > CHOICE_SORT_SENTENCE_MAX ? "textLength" : null;
  }
  if (collapse(raw) === "") return "textEmpty";
  const c = checkWordText(raw, 1, CHOICE_SORT_WORD_MAX, 1);
  if (c.ok) return null;
  if (c.reason === "badChars" || c.reason === "letters") return "textChars";
  if (c.reason === "length") return "textLength";
  return "textEdges";
}

/** Same checks as ChoiceSortRules.normalizeItems, per row. */
export function validateRows(
  kind: SortKind,
  rows: readonly ChoiceSortDraft[],
): RowsCheck {
  const out: RowsCheck = {
    rows: {},
    duplicates: {},
    countProblem:
      rows.length < CHOICE_SORT_MIN_ITEMS ||
      rows.length > CHOICE_SORT_MAX_ITEMS,
    ok: true,
  };
  const byKey = new Map<string, number[]>();
  rows.forEach((r, i) => {
    const problems: RowProblem[] = [];
    const t = textProblem(kind, r.text);
    if (t) problems.push(t);
    if (!r.choice) problems.push("choice");
    if (collapse(r.hint).length > CHOICE_SORT_HINT_MAX)
      problems.push("hintLength");
    if (collapse(r.note).length > CHOICE_SORT_NOTE_MAX)
      problems.push("noteLength");
    if (SORT_KINDS[kind].format === "GAP_SENTENCE") {
      const forms = [collapse(r.serForm), collapse(r.estarForm)];
      if (forms.includes("")) problems.push("formEmpty");
      else if (forms.some((f) => !/^\p{L}+( \p{L}+)*$/u.test(f)))
        problems.push("formChars");
      else if (forms.some((f) => f.length > CHOICE_SORT_FORM_MAX))
        problems.push("formLength");
    }
    out.rows[r.key] = problems;
    if (!t) {
      const g = normalizeGapSentence(r.text);
      const compared =
        SORT_KINDS[kind].format === "GAP_SENTENCE" && g.ok ? g.text : r.text;
      const k = duplicateKey(compared, r.hint);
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

export interface PastedItems {
  rows: {
    text: string;
    choice: Choice;
    hint: string;
    serForm: string;
    estarForm: string;
  }[];
  unrecognized: { line: number; text: string; reason: "prefix" | "gap" }[];
}

/**
 * Reads pasted lines, one item per non-empty line, the answer first (case ignored), an optional
 * trailing "(…)" as the hint:
 * gender "el mapa" / "la cometa (juguete)"; ser/estar "estar: Madrid [es|está] en España.", the two
 * verbs in brackets where the gap goes, the ser one first. One verb alone is taken as the form of
 * the line's own verb, and a ___ line as neither: the teacher fills in the rest.
 */
export function parsePasted(kind: SortKind, text: string): PastedItems {
  const sentences = SORT_KINDS[kind].format === "GAP_SENTENCE";
  const prefix = sentences
    ? /^\s*(ser|estar)\s*:\s*(.+?)\s*$/i
    : /^\s*(el|la)\s+(.+?)\s*$/i;
  const out: PastedItems = { rows: [], unrecognized: [] };
  text.split(/\r?\n/).forEach((raw, i) => {
    if (raw.trim() === "") return;
    const fail = (reason: "prefix" | "gap") =>
      out.unrecognized.push({ line: i + 1, text: raw.trim(), reason });
    const m = prefix.exec(raw);
    if (!m) {
      fail("prefix");
      return;
    }
    let rest = m[2];
    let hint = "";
    const h = /^(.*?)\s*\(([^()]*)\)$/.exec(rest);
    if (h && h[1].trim() !== "") {
      rest = h[1];
      hint = collapse(h[2]);
    }
    const choice = m[1].toUpperCase() as Choice;
    if (sentences) {
      const bracket = /\[([^[\]]*)\]/.exec(rest);
      let serForm = "";
      let estarForm = "";
      if (bracket && !rest.includes(GAP)) {
        const [a, b] = bracket[1].split("|").map(collapse);
        if (b !== undefined) [serForm, estarForm] = [a, b];
        else if (choice === "SER") serForm = a;
        else estarForm = a;
      }
      if (bracket && !rest.includes(GAP)) rest = rest.replace(bracket[0], GAP);
      const g = normalizeGapSentence(rest);
      if (!g.ok) {
        fail("gap");
        return;
      }
      out.rows.push({ text: g.text, choice, hint, serForm, estarForm });
    } else {
      out.rows.push({
        text: collapse(rest).toLowerCase(),
        choice,
        hint,
        serForm: "",
        estarForm: "",
      });
    }
  });
  return out;
}
