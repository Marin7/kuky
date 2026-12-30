// Spec 090: import one page activity from a pasted JSON document (format "kuky-activity", version 1).
// The server parses and validates the text; this module only calls it and turns a valid document into a
// readable summary for the teacher.
import { API_ORIGIN } from "@/lib/api";
import type { AdminPageBlock } from "@/lib/pageBlocks";

const API_BASE = `${API_ORIGIN}/api/v1`;

/** Same limit as the server; longer text is refused before it is sent. */
export const ACTIVITY_IMPORT_MAX_LENGTH = 200_000;

export interface ImportProblem {
  path: string;
  message: string;
}

export interface ImportCheck {
  problems: ImportProblem[];
  blockCount: number;
}

/** Thrown by the API calls: the house error shape, plus the problems of an invalid document. */
export interface ImportError {
  error: string;
  message: string;
  problems?: ImportProblem[];
}

async function post<T>(path: string, text: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const data = await res.json().catch(() => ({
    error: "UNKNOWN",
    message: res.statusText,
  }));
  if (!res.ok) throw data as ImportError;
  return data as T;
}

/** The dry run: every problem the import would meet; creates nothing. */
export const checkActivityImport = (pageId: string, text: string) =>
  post<ImportCheck>(
    `/admin/lesson-pages/${pageId}/activity-import?dryRun=true`,
    text,
  );

/** Creates the activity and its blocks at the end of the page's draft; returns the page's blocks. */
export const importActivity = (pageId: string, text: string) =>
  post<AdminPageBlock[]>(`/admin/lesson-pages/${pageId}/activity-import`, text);

/** The instructions to give Claude (format, limits and one example per kind), as plain text. */
export async function fetchActivityImportInstructions(): Promise<string> {
  const res = await fetch(`${API_BASE}/admin/activity-import/instructions`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error(res.statusText);
  return res.text();
}

/** Removes one surrounding Markdown code fence, as the server does. */
export function stripFence(text: string): string {
  const m = /^```[A-Za-z0-9_-]*\s*\n([\s\S]*?)\n?```$/.exec(text.trim());
  return m ? m[1].trim() : text.trim();
}

/** Instant, local feedback while typing: null when the text parses as JSON, else the parser's message. */
export function localJsonError(text: string): string | null {
  const body = stripFence(text);
  if (!body) return null;
  try {
    JSON.parse(body);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

// ---- readable summary -------------------------------------------------------------------------------

export type ImportKind =
  | "QUESTION"
  | "FILL_ANSWER"
  | "MULTI_BLANK"
  | "DRAG_DROP"
  | "MATCHING"
  | "SORT"
  | "CLASSIFY"
  | "FIND_ERRORS"
  | "CHAT"
  | "SCENE";

export interface ImportSummary {
  kind: ImportKind;
  prompt: string;
  explanation: string;
  /** Readable answer-key lines, e.g. "✓ Gracias" or "comer ↔ a mânca". */
  lines: string[];
  /** Lines about distractors and the like, shown less prominently. */
  notes: string[];
  explicitLayout: boolean;
  /** The explicit rows as labels, when the document gives them. */
  rows: string[][];
}

type Json = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Json =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {};

/**
 * A readable summary of a document the server has accepted: the kind, the instruction and the answer key,
 * with local block names replaced by their labels/texts. Null when the text is not a single object.
 */
export function summarizeImport(text: string): ImportSummary | null {
  let doc: Json;
  try {
    const parsed: unknown = JSON.parse(stripFence(text));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return null;
    doc = parsed as Json;
  } catch {
    return null;
  }
  const names = new Map<string, string>();
  for (const raw of list(doc.blocks)) {
    const b = obj(raw);
    const label =
      str(b.label) || str(b.text) || str(b.title) || `(${str(b.type)})`;
    names.set(str(b.id), label.replace(/\s+/g, " ").trim());
  }
  const name = (v: unknown) =>
    str(v) === "activity" ? "▣" : (names.get(str(v)) ?? str(v));
  const answers = (v: unknown) => list(v).map(str).join(" · ");
  const kind = str(doc.kind).toUpperCase() as ImportKind;
  const lines: string[] = [];
  const notes: string[] = [];

  switch (kind) {
    case "QUESTION":
      for (const a of list(doc.answers))
        lines.push(`${str(a) === str(doc.correct) ? "✓" : "✗"} ${name(a)}`);
      break;
    case "FILL_ANSWER":
      lines.push(`${name(doc.input)} → ${answers(doc.accepted)}`);
      break;
    case "MULTI_BLANK":
      list(doc.blanks).forEach((raw, i) => {
        const b = obj(raw);
        lines.push(`${i + 1}. ${answers(b.accepted)}`);
      });
      break;
    case "DRAG_DROP":
      for (const raw of list(doc.targets)) {
        const t = obj(raw);
        lines.push(
          `${name(t.input)} ← ${list(t.accepts).map(name).join(" · ")}`,
        );
      }
      break;
    case "MATCHING": {
      const paired = new Set<string>();
      for (const raw of list(doc.pairs)) {
        const p = Array.isArray(raw) ? raw : [obj(raw).left, obj(raw).right];
        paired.add(str(p[1]));
        lines.push(`${name(p[0])} ↔ ${name(p[1])}`);
      }
      const extra = list(doc.right).filter((r) => !paired.has(str(r)));
      if (extra.length) notes.push(extra.map(name).join(" · "));
      break;
    }
    case "SORT":
      list(doc.order).forEach((id, i) => lines.push(`${i + 1}. ${name(id)}`));
      break;
    case "CLASSIFY":
      for (const c of list(doc.categories)) {
        const items = list(doc.items)
          .map(obj)
          .filter((it) => str(it.category) === str(c))
          .map((it) => name(it.block));
        lines.push(`${name(c)}: ${items.join(" · ")}`);
      }
      break;
    case "FIND_ERRORS":
      for (const raw of list(doc.items)) {
        const it = obj(raw);
        const correction = str(it.correction);
        lines.push(
          it.wrong === true
            ? `✗ ${name(it.block)}${correction ? ` → ${correction}` : ""}`
            : `✓ ${name(it.block)}`,
        );
      }
      break;
    case "CHAT":
    case "SCENE": {
      const speaker = str(doc.contact) || str(doc.character);
      if (speaker) lines.push(`${speaker}:`);
      list(doc.messages).forEach((raw, i) => {
        const m = obj(raw);
        lines.push(`${i + 1}. ${str(m.text)}`);
        for (const o of list(m.options))
          lines.push(
            `${str(o).trim() === str(m.correct).trim() ? "✓" : "✗"} ${str(o)}`,
          );
        if (m.accepted) lines.push(`→ ${answers(m.accepted)}`);
      });
      break;
    }
    default:
      return null;
  }

  const layoutRows = list(obj(doc.layout).rows);
  return {
    kind,
    prompt: str(doc.prompt),
    explanation: str(doc.explanation),
    lines,
    notes,
    explicitLayout: layoutRows.length > 0,
    rows: layoutRows.map((r) => list(r).map(name)),
  };
}
