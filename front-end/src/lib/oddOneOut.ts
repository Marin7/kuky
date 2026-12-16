// The game "El intruso" (spec 095). The rules live on the server (OddOneOutRules.java): the intruder
// of a group reaches the browser only when the player picks in that group (one request per pick),
// never otherwise. Shuffling, the countdown, the result and "Repasar fallos" stay here. The limits,
// `duplicateKey` and the row checks below mirror OddOneOutRules / GameText for the teacher's form —
// keep them identical.
import { API_ORIGIN } from "@/lib/api";
import { fold, type ApiError } from "@/lib/guessWord";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const ODD_ONE_OUT_MIN_GROUPS = 5;
export const ODD_ONE_OUT_MAX_GROUPS = 30;
export const ODD_ONE_OUT_ITEMS = 4;
export const ODD_ONE_OUT_TOPIC_MAX = 60;
export const ODD_ONE_OUT_ITEM_MAX = 40;
export const ODD_ONE_OUT_EXPLANATION_MAX = 200;
export const FORBIDDEN_ITEM_CHARS = [",", "*", "|"] as const;

/** Round lengths in minutes; 0 = no time limit. */
export const TIMER_CHOICES = [0, 2, 3, 5] as const;
/** How long a right pick is shown before the next group. */
export const RIGHT_MS = 2000;

export type { ApiError };

export interface OddOneOutListItem {
  id: string;
  number: number;
  topic: string;
  groupCount: number;
}

export interface OddOneOutItem {
  id: string;
  text: string;
}

export interface OddOneOutGroupCard {
  id: string;
  items: OddOneOutItem[];
}

export interface OddOneOutStart {
  id: string;
  number: number;
  total: number;
  topic: string;
  groups: OddOneOutGroupCard[];
  version: string;
}

export interface PickResult {
  correct: boolean;
  intruderId: string;
  explanation: string;
}

export interface AdminOddOneOutGroup {
  id: string;
  items: OddOneOutItem[];
  intruderIndex: number;
  explanation: string;
}

export interface AdminOddOneOutSet {
  id: string;
  position: number;
  topic: string;
  groupCount: number;
  groups: AdminOddOneOutGroup[];
  updatedAt: string;
}

export interface OddOneOutInput {
  topic: string;
  groups: {
    id?: string;
    items: { id?: string; text: string }[];
    intruderIndex: number | null;
    explanation: string;
  }[];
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

const SETS = "/games/odd-one-out/sets";

export const getOddOneOutSets = () => apiCall<OddOneOutListItem[]>(SETS);

export const startOddOneOutSet = (id: string) =>
  apiCall<OddOneOutStart>(`${SETS}/${encodeURIComponent(id)}`);

export const pickItem = (
  id: string,
  version: string,
  groupId: string,
  itemId: string,
) =>
  apiCall<PickResult>(`${SETS}/${encodeURIComponent(id)}/pick`, {
    method: "POST",
    body: JSON.stringify({ version, groupId, itemId }),
  });

// ---- Teacher --------------------------------------------------------------------------

const ADMIN_SETS = "/admin/games/odd-one-out/sets";

export const adminListOddOneOutSets = () =>
  apiCall<AdminOddOneOutSet[]>(ADMIN_SETS);

export const adminGetOddOneOutSet = (id: string) =>
  apiCall<AdminOddOneOutSet>(`${ADMIN_SETS}/${id}`);

export const adminCreateOddOneOutSet = (input: OddOneOutInput) =>
  apiCall<AdminOddOneOutSet>(ADMIN_SETS, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const adminUpdateOddOneOutSet = (id: string, input: OddOneOutInput) =>
  apiCall<AdminOddOneOutSet>(`${ADMIN_SETS}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

/** Moves a set to a 1-based position (clamped); returns the whole list. */
export const adminMoveOddOneOutSet = (id: string, position: number) =>
  apiCall<AdminOddOneOutSet[]>(`${ADMIN_SETS}/${id}/position`, {
    method: "PUT",
    body: JSON.stringify({ position }),
  });

export const adminDeleteOddOneOutSet = (id: string) =>
  apiCall<void>(`${ADMIN_SETS}/${id}`, { method: "DELETE" });

// ---- Teacher's form (mirrors OddOneOutRules.java / GameText.java) ---------------------

const collapse = (raw: string) => raw.trim().replace(/\s+/g, " ");

/** Two items of a group may not share this key: case, accents and extra spaces ignored, Ñ ≠ N. */
export const duplicateKey = (text: string) =>
  [...collapse(text).toUpperCase()].map(fold).join("");

export interface GroupDraft {
  /** Local row key, never sent. */
  key: string;
  id?: string;
  items: { id?: string; text: string }[];
  intruderIndex: number | null;
  explanation: string;
}

let draftKey = 0;
export const newDraftKey = () => `g${++draftKey}`;

export const emptyGroup = (): GroupDraft => ({
  key: newDraftKey(),
  items: Array.from({ length: ODD_ONE_OUT_ITEMS }, () => ({ text: "" })),
  intruderIndex: null,
  explanation: "",
});

export type GroupProblem =
  | { code: "empty" | "tooLong" | "forbidden"; item: number }
  | { code: "duplicate"; first: number; item: number }
  | { code: "noIntruder" | "explanationTooLong" };

export interface GroupsCheck {
  topicTooLong: boolean;
  /** Set when the number of groups is outside the allowed range. */
  countProblem: number | null;
  rows: Record<string, GroupProblem[]>;
  ok: boolean;
}

export function validateGroups(
  topic: string,
  groups: GroupDraft[],
): GroupsCheck {
  const out: GroupsCheck = {
    topicTooLong: collapse(topic).length > ODD_ONE_OUT_TOPIC_MAX,
    countProblem:
      groups.length < ODD_ONE_OUT_MIN_GROUPS ||
      groups.length > ODD_ONE_OUT_MAX_GROUPS
        ? groups.length
        : null,
    rows: {},
    ok: false,
  };
  for (const g of groups) {
    const problems: GroupProblem[] = [];
    const seen = new Map<string, number>();
    g.items.forEach((it, i) => {
      const item = i + 1;
      const text = collapse(it.text);
      if (!text) problems.push({ code: "empty", item });
      else if (text.length > ODD_ONE_OUT_ITEM_MAX)
        problems.push({ code: "tooLong", item });
      else if (FORBIDDEN_ITEM_CHARS.some((c) => text.includes(c)))
        problems.push({ code: "forbidden", item });
      if (text) {
        const key = duplicateKey(text);
        const first = seen.get(key);
        if (first !== undefined)
          problems.push({ code: "duplicate", first, item });
        else seen.set(key, item);
      }
    });
    if (g.intruderIndex === null) problems.push({ code: "noIntruder" });
    if (collapse(g.explanation).length > ODD_ONE_OUT_EXPLANATION_MAX)
      problems.push({ code: "explanationTooLong" });
    out.rows[g.key] = problems;
  }
  out.ok =
    !out.topicTooLong &&
    out.countProblem === null &&
    Object.values(out.rows).every((p) => p.length === 0);
  return out;
}

export interface PastedGroups {
  groups: GroupDraft[];
  rejected: { line: number; text: string; reason: "count" | "marker" }[];
}

/**
 * Reads pasted lines, one group per non-empty line: four items separated by commas, the intruder
 * between asterisks, an optional explanation after the first "|" —
 * "perro, gato, *mesa*, caballo | La mesa no es un animal."
 */
export function parsePastedGroups(text: string): PastedGroups {
  const out: PastedGroups = { groups: [], rejected: [] };
  text.split(/\r?\n/).forEach((raw, i) => {
    if (raw.trim() === "") return;
    const bar = raw.indexOf("|");
    const left = bar >= 0 ? raw.slice(0, bar) : raw;
    const explanation = bar >= 0 ? collapse(raw.slice(bar + 1)) : "";
    const fail = (reason: "count" | "marker") =>
      out.rejected.push({ line: i + 1, text: raw.trim(), reason });
    const parts = left.split(",").map(collapse);
    if (parts.length !== ODD_ONE_OUT_ITEMS || parts.some((p) => !p)) {
      fail("count");
      return;
    }
    const starred = parts.map((p) => /^\*([^*]*)\*$/.exec(p));
    const marked = starred.filter(Boolean).length;
    const items = parts.map((p, k) => collapse(starred[k]?.[1] ?? p));
    if (marked !== 1 || items.some((t) => !t || t.includes("*"))) {
      fail("marker");
      return;
    }
    out.groups.push({
      key: newDraftKey(),
      items: items.map((t) => ({ text: t })),
      intruderIndex: starred.findIndex(Boolean),
      explanation,
    });
  });
  return out;
}
