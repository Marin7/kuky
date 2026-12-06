// Page content blocks: up to 100 typed blocks (TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP) under a lesson page's title and
// description, arranged in rows of 1–3 (see lib/pageLayout.ts). TEXT content is a rich-text
// document (ProseMirror-style JSON) that the server normalizes before storing. The public view
// receives blocks inside GET /lessons/{id}; the admin calls are teacher-only (/api/v1/admin/**).
import { API_ORIGIN } from "@/lib/api";
import type { ApiError } from "@/lib/lessons";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const PAGE_BLOCK_MAX = 100;
export const TEXT_BLOCK_MAX_LENGTH = 10000;

export interface RichTextMark {
  type: string;
  attrs?: { href?: string };
}

export interface RichTextNode {
  type: string;
  attrs?: { level?: number };
  text?: string;
  marks?: RichTextMark[];
  content?: RichTextNode[];
}

export interface RichTextDoc {
  type: "doc";
  content: RichTextNode[];
}

export const IMAGE_TEXT_MAX_LENGTH = 200;

export interface TextBlock {
  id: string;
  type: "TEXT";
  /** 1-based row; blocks sharing a row sit side by side, in array order. */
  row: number;
  content: RichTextDoc;
}

export interface ImageBlockContent {
  imageId: string;
  /** Library image version; part of the public image URL. */
  version: number;
  /** Alternative description; empty = decorative. */
  alt: string;
  caption: string;
}

export interface ImageBlock {
  id: string;
  type: "IMAGE";
  row: number;
  content: ImageBlockContent;
}

// Button blocks. Color and size ids mirror the server's ButtonContent.java — keep identical.
export const BUTTON_LABEL_MAX_LENGTH = 40;
export const BUTTON_COLORS = [
  "primary",
  "blue",
  "green",
  "amber",
  "red",
  "slate",
] as const;
export const BUTTON_SIZES = ["SMALL", "MEDIUM", "LARGE"] as const;
export type ButtonColor = (typeof BUTTON_COLORS)[number];
export type ButtonSize = (typeof BUTTON_SIZES)[number];

export interface ButtonBlockContent {
  label: string;
  color: ButtonColor;
  size: ButtonSize;
}

export const DEFAULT_BUTTON: ButtonBlockContent = {
  label: "Botón",
  color: "primary",
  size: "MEDIUM",
};

/** Role of a block linked to a drag-and-drop activity (spec 075); public data tags only playable ones. */
export type LinkRole = "ITEM" | "TARGET";

export interface ButtonBlock {
  id: string;
  type: "BUTTON";
  row: number;
  content: ButtonBlockContent;
  /**
   * Set when the button is an answer of an activity (spec 074). On the public page only for a
   * playable activity, and it never says which answer is the correct one.
   */
  activityId?: string;
  /** Spec 075: "ITEM" when the button is a draggable item of a linked drag-and-drop activity. */
  activityRole?: LinkRole;
}

// Text input blocks. The label limit mirrors the server's TextInputContent.java — keep identical.
// What a visitor types is client state only: it is never sent or stored.
export const TEXT_INPUT_LABEL_MAX_LENGTH = 100;
export const TEXT_INPUT_ANSWER_MAX_LENGTH = 2000;

export interface TextInputBlockContent {
  label: string;
}

export const DEFAULT_TEXT_INPUT: TextInputBlockContent = { label: "" };

export interface TextInputBlock {
  id: string;
  type: "TEXT_INPUT";
  row: number;
  content: TextInputBlockContent;
  /** Spec 075: set when the text box is a drop target of a linked drag-and-drop activity. */
  activityId?: string;
  activityRole?: LinkRole;
}

// Activity blocks (spec 069, reworked by 074): a top-level block that LINKS up to
// ACTIVITY_MAX_ANSWERS existing BUTTON blocks of the page as its answers (`answerIds`, in answer
// order); the teacher marks one as correct. The buttons stay ordinary blocks anywhere in the page
// layout. The limits mirror the server's ActivityContent.java — keep identical. The public lesson
// JSON carries only `prompt` on the activity and an `activityId` on each answer button;
// `answerIds`, `explanation` and `correctButtonId` exist only in admin responses (the server
// checks answers, see checkActivityAnswer), and an activity with fewer than ACTIVITY_MIN_ANSWERS
// answers or no correct one is not delivered to visitors at all.
export const ACTIVITY_PROMPT_MAX_LENGTH = 300;
export const ACTIVITY_EXPLANATION_MAX_LENGTH = 300;
export const ACTIVITY_MIN_ANSWERS = 2;
export const ACTIVITY_MAX_ANSWERS = 4;

export interface ActivityPublicContent {
  prompt: string;
  /** Admin only — never present in public lesson data. */
  explanation?: string;
  /** Admin only — the linked answer buttons, in order; never present in public lesson data. */
  answerIds?: string[];
  /** Admin only (null while none is marked) — never present in public lesson data. */
  correctButtonId?: string | null;
}

export interface ActivityContent extends ActivityPublicContent {
  explanation: string;
  answerIds: string[];
  correctButtonId: string | null;
}

export const DEFAULT_ACTIVITY: ActivityContent = {
  prompt: "",
  explanation: "",
  answerIds: [],
  correctButtonId: null,
};

export interface ActivityBlock {
  id: string;
  type: "ACTIVITY";
  row: number;
  content: ActivityPublicContent;
}

/** A block that can sit at the top level of a page or inside a group. */
export type LeafBlock = TextBlock | ImageBlock | ButtonBlock | TextInputBlock;

// Group blocks: a top-level container holding up to GROUP_MAX_CHILDREN leaf blocks (the constant
// lives in lib/pageLayout.ts, mirroring PageLayout.MAX_GROUP_CHILDREN in the back-end), placed
// in rows of up to 2 inside a frame (`row` is 1-based inside the group). Groups never nest.
export interface GroupBlock {
  id: string;
  type: "GROUP";
  row: number;
  content: Record<string, never>;
  children: LeafBlock[];
}

// Fill-in-the-answer blocks (spec 070): a top-level, childless activity where the visitor types the
// answer. The limits and `normalizeAnswer` mirror the server's FillAnswerContent.java — keep identical.
// The public lesson JSON carries only `prompt`; `answers` and `explanation` exist only in admin
// responses (the server checks and reveals, see checkFillAnswer / revealFillAnswer), and a block with
// no accepted answer is not delivered to visitors at all.
export const FILL_ANSWER_PROMPT_MAX_LENGTH = 300;
export const FILL_ANSWER_ANSWER_MAX_LENGTH = 100;
export const FILL_ANSWER_MAX_ANSWERS = 5;
export const FILL_ANSWER_EXPLANATION_MAX_LENGTH = 300;
/** Wrong tries (in the current visit) before "Mostrar respuesta" appears. Page behaviour only. */
export const FILL_ANSWER_WRONG_TRIES_TO_REVEAL = 3;

export interface FillAnswerPublicContent {
  prompt: string;
  /** Admin only — never present in public lesson data. */
  answers?: string[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface FillAnswerContent extends FillAnswerPublicContent {
  answers: string[];
  explanation: string;
}

export const DEFAULT_FILL_ANSWER: FillAnswerContent = {
  prompt: "Completa: ___",
  answers: [],
  explanation: "",
};

export interface FillAnswerBlock {
  id: string;
  type: "FILL_ANSWER";
  row: number;
  content: FillAnswerPublicContent;
}

// True/false blocks (spec 071): a top-level, childless activity where the visitor picks Verdadero or
// Falso. The limits mirror the server's TrueFalseContent.java — keep identical. The public lesson JSON
// carries only `prompt`; `correct` and `explanation` exist only in admin responses (the server checks,
// see checkTrueFalse), and a block the teacher has not marked true or false (`correct: null`) is not
// delivered to visitors at all.
export const TRUE_FALSE_PROMPT_MAX_LENGTH = 300;
export const TRUE_FALSE_EXPLANATION_MAX_LENGTH = 300;

export interface TrueFalsePublicContent {
  prompt: string;
  /** Admin only — never present in public lesson data. `null` = draft. */
  correct?: boolean | null;
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface TrueFalseContent extends TrueFalsePublicContent {
  correct: boolean | null;
  explanation: string;
}

export const DEFAULT_TRUE_FALSE: TrueFalseContent = {
  prompt: "Afirmación",
  correct: null,
  explanation: "",
};

export interface TrueFalseBlock {
  id: string;
  type: "TRUE_FALSE";
  row: number;
  content: TrueFalsePublicContent;
}

// Drag-and-drop blocks (spec 072): a top-level, childless activity where the visitor drags word chips
// into the `___` blanks of a text. The limits mirror the server's DragDropContent.java — keep identical.
// The public lesson JSON carries only `prompt`, the chips (id + label) and `bankReusable`; `blanks`
// (the accepted chips) and `explanation` exist only in admin responses (the server checks, see
// checkDragDrop), and a block with a blank that has no accepted chip yet is not delivered to visitors.
export const DRAG_DROP_PROMPT_MAX_LENGTH = 500;
export const DRAG_DROP_MAX_BLANKS = 10;
export const DRAG_DROP_MAX_BANK_ITEMS = 30;
export const DRAG_DROP_LABEL_MAX_LENGTH = 40;
export const DRAG_DROP_MAX_ACCEPTED_PER_BLANK = 10;
export const DRAG_DROP_EXPLANATION_MAX_LENGTH = 300;
export const DRAG_DROP_ALT_MAX_LENGTH = 200;

export interface DragDropChip {
  id: string;
  label: string;
}

/** A library picture a blank is attached to (PICTURES layout): the drop box sits under it. */
export interface DragDropPicture {
  imageId: string;
  alt: string;
  version: number;
}

export interface DragDropBlank {
  correctBankIds: string[];
  /** PICTURES layout only: the library image this blank belongs to. All blanks have one, or none. */
  imageId?: string;
  alt?: string;
}

export interface DragDropPublicContent {
  /** Text layout: the passage with `___` blanks. Picture layout: an optional instruction. */
  prompt: string;
  bank: DragDropChip[];
  /** PICTURES layout only: one picture per blank, in blank order (no `___` in the prompt). */
  pictures?: DragDropPicture[];
  /** Some chip is accepted by several blanks, so chips stay available once placed. */
  bankReusable?: boolean;
  /** Admin only — never present in public lesson data. One entry per blank, in order. */
  blanks?: DragDropBlank[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface DragDropContent extends DragDropPublicContent {
  blanks: DragDropBlank[];
  explanation: string;
}

export const DEFAULT_DRAG_DROP: DragDropContent = {
  prompt: "Completa la frase: ___",
  bank: [],
  blanks: [{ correctBankIds: [] }],
  explanation: "",
};

export interface DragDropBlock {
  id: string;
  type: "DRAG_DROP";
  row: number;
  content: DragDropPublicContent;
}

/** The chip placed in each blank (`null` = empty), in blank order. */
export type DragDropPlacements = (string | null)[];

/** Why a drag-and-drop content cannot be shown to visitors yet; empty when it is playable. */
export function dragDropMissing(
  content: DragDropContent,
): ("chips" | "accepted")[] {
  const missing: ("chips" | "accepted")[] = [];
  if (content.bank.length === 0) missing.push("chips");
  const ids = new Set(content.bank.map((c) => c.id));
  const incomplete =
    content.blanks.length === 0 ||
    content.blanks.some(
      (b) =>
        b.correctBankIds.length === 0 ||
        b.correctBankIds.some((id) => !ids.has(id)),
    );
  if (incomplete) missing.push("accepted");
  return missing;
}

// Linked drag-and-drop activity (spec 075): a top-level block that LINKS 2-10 existing BUTTON blocks
// of the page as draggable items (`itemIds`) and 1-10 existing TEXT_INPUT blocks as drop targets
// (`targets`, in placement order, each with the items it accepts). The linked blocks stay ordinary
// blocks anywhere in the layout. The limits mirror the server's LinkedDragDropContent.java — keep
// identical. Public JSON carries only `prompt` and `targetIds` (the existing targets in placement
// order) on the activity, and `activityId` + `activityRole` on each linked block; accepted items and
// the explanation exist only in admin responses (the server checks placements, see
// checkLinkedDragDrop). A repeated item is wrong: an item sits in one target at a time.
export const LINKED_DRAG_DROP_PROMPT_MAX_LENGTH = 300;
export const LINKED_DRAG_DROP_EXPLANATION_MAX_LENGTH = 300;
export const LINKED_DRAG_DROP_MIN_ITEMS = 2;
export const LINKED_DRAG_DROP_MAX_ITEMS = 10;
export const LINKED_DRAG_DROP_MAX_TARGETS = 10;
export const LINKED_DRAG_DROP_MAX_ACCEPTED = 10;

export interface LinkedDragDropTarget {
  id: string;
  acceptedIds: string[];
}

export interface LinkedDragDropPublicContent {
  prompt: string;
  /** Public only — the existing targets in placement order. */
  targetIds?: string[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
  itemIds?: string[];
  targets?: LinkedDragDropTarget[];
}

export interface LinkedDragDropContent extends LinkedDragDropPublicContent {
  explanation: string;
  itemIds: string[];
  targets: LinkedDragDropTarget[];
}

export const DEFAULT_LINKED_DRAG_DROP: LinkedDragDropContent = {
  prompt: "",
  explanation: "",
  itemIds: [],
  targets: [],
};

export interface LinkedDragDropBlock {
  id: string;
  type: "DRAG_DROP_LINKED";
  row: number;
  content: LinkedDragDropPublicContent;
}

/**
 * Why a linked drag-and-drop content cannot be shown to visitors yet (same rule as the server's
 * isPlayable); empty when it is playable. `existingItems`/`existingTargets` are the ids of the page's
 * buttons / text boxes.
 */
export function linkedDragDropMissing(
  content: LinkedDragDropContent,
  existingItems: Set<string>,
  existingTargets: Set<string>,
): ("items" | "targets" | "accepted")[] {
  const missing: ("items" | "targets" | "accepted")[] = [];
  const items = content.itemIds.filter((id) => existingItems.has(id));
  const targets = content.targets.filter((t) => existingTargets.has(t.id));
  if (items.length < LINKED_DRAG_DROP_MIN_ITEMS) missing.push("items");
  if (targets.length === 0) missing.push("targets");
  else if (
    targets.some((t) => !t.acceptedIds.some((id) => items.includes(id)))
  ) {
    missing.push("accepted");
  }
  return missing;
}

export type PageBlock =
  | LeafBlock
  | GroupBlock
  | ActivityBlock
  | FillAnswerBlock
  | TrueFalseBlock
  | DragDropBlock
  | LinkedDragDropBlock;

interface AdminBlockFields {
  lessonPageId: string;
  /** 1-based. */
  position: number;
  createdAt: string;
  updatedAt: string;
}

export type AdminTextBlock = TextBlock & AdminBlockFields;
export type AdminImageBlock = ImageBlock & AdminBlockFields;
export type AdminButtonBlock = ButtonBlock & AdminBlockFields;
export type AdminTextInputBlock = TextInputBlock & AdminBlockFields;
export type AdminLeafBlock =
  | AdminTextBlock
  | AdminImageBlock
  | AdminButtonBlock
  | AdminTextInputBlock;
export type AdminGroupBlock = Omit<GroupBlock, "children"> &
  AdminBlockFields & { children: AdminLeafBlock[] };
export type AdminActivityBlock = Omit<ActivityBlock, "content"> &
  AdminBlockFields & { content: ActivityContent };
export type AdminFillAnswerBlock = Omit<FillAnswerBlock, "content"> &
  AdminBlockFields & { content: FillAnswerContent };
export type AdminTrueFalseBlock = Omit<TrueFalseBlock, "content"> &
  AdminBlockFields & { content: TrueFalseContent };
export type AdminDragDropBlock = Omit<DragDropBlock, "content"> &
  AdminBlockFields & { content: DragDropContent };
export type AdminLinkedDragDropBlock = Omit<LinkedDragDropBlock, "content"> &
  AdminBlockFields & { content: LinkedDragDropContent };
export type AdminPageBlock =
  | AdminLeafBlock
  | AdminGroupBlock
  | AdminActivityBlock
  | AdminFillAnswerBlock
  | AdminTrueFalseBlock
  | AdminDragDropBlock
  | AdminLinkedDragDropBlock;

/** Same rule as the server's RichTextDocument.isSafeHref. */
export function isSafeHref(href: string | undefined | null): boolean {
  if (!href) return false;
  const h = href.trim();
  if (!h || h.length > 2000) return false;
  for (let i = 0; i < h.length; i++) {
    const c = h.charCodeAt(i);
    if (c <= 0x20 || c === 0x7f) return false;
  }
  if (h.startsWith("/"))
    return h.length === 1 || (h[1] !== "/" && h[1] !== "\\");
  return /^(https?:\/\/|mailto:|tel:)./i.test(h);
}

/** Sum of text-node lengths in a document. */
export function visibleLength(node: RichTextNode | RichTextDoc): number {
  const own = node.type === "text" ? (node.text?.length ?? 0) : 0;
  return (
    own + (node.content ?? []).reduce((sum, c) => sum + visibleLength(c), 0)
  );
}

export function hasVisibleText(node: RichTextNode | RichTextDoc): boolean {
  if (node.type === "text" && (node.text ?? "").trim() !== "") return true;
  return (node.content ?? []).some(hasVisibleText);
}

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) {
    throw data as ApiError;
  }
  return data as T;
}

export const listPageBlocks = (pageId: string) =>
  apiCall<AdminPageBlock[]>(`/admin/lesson-pages/${pageId}/blocks`);

export const createTextBlock = (
  pageId: string,
  content: RichTextDoc,
  parentId?: string,
) =>
  apiCall<AdminPageBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "TEXT", content, parentId }),
  });

export const createImageBlock = (
  pageId: string,
  imageId: string,
  alt = "",
  caption = "",
  parentId?: string,
) =>
  apiCall<AdminImageBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({
      type: "IMAGE",
      imageId,
      content: { alt, caption },
      parentId,
    }),
  });

/** Updates alt/caption and, when `imageId` is given, swaps the block's library image. */
export const updateImageBlock = (
  id: string,
  content: { alt: string; caption: string },
  imageId?: string,
) =>
  apiCall<AdminImageBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content, imageId }),
  });

export const createButtonBlock = (
  pageId: string,
  content: ButtonBlockContent = DEFAULT_BUTTON,
  parentId?: string,
) =>
  apiCall<AdminButtonBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "BUTTON", content, parentId }),
  });

export const updateButtonBlock = (id: string, content: ButtonBlockContent) =>
  apiCall<AdminButtonBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export const createTextInputBlock = (
  pageId: string,
  content: TextInputBlockContent = DEFAULT_TEXT_INPUT,
  parentId?: string,
) =>
  apiCall<AdminTextInputBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "TEXT_INPUT", content, parentId }),
  });

export const updateTextInputBlock = (
  id: string,
  content: TextInputBlockContent,
) =>
  apiCall<AdminTextInputBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

/** Appends an activity (no answers yet); the teacher then links existing buttons as its answers. */
export const createActivityBlock = (
  pageId: string,
  content: ActivityContent = DEFAULT_ACTIVITY,
) =>
  apiCall<AdminActivityBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "ACTIVITY", content }),
  });

export const updateActivityBlock = (id: string, content: ActivityContent) =>
  apiCall<AdminActivityBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export interface ActivityAnswerResult {
  correct: boolean;
  /** Present only for a correct answer, and only when the teacher wrote one. */
  explanation?: string;
}

/** Asks the server whether a button is the right answer; a wrong answer reveals nothing else. */
export const checkActivityAnswer = (activityId: string, buttonId: string) =>
  apiCall<ActivityAnswerResult>(`/lesson-page-blocks/${activityId}/check`, {
    method: "POST",
    body: JSON.stringify({ buttonId }),
  });

/**
 * The answer check for an activity: against the server for public content, or locally when the
 * content carries `correctButtonId` (admin content, i.e. the builder preview — no request needed).
 */
export function activityChecker(
  activityId: string,
  content: ActivityPublicContent,
): (buttonId: string) => Promise<ActivityAnswerResult> {
  if (!("correctButtonId" in content)) {
    return (id) => checkActivityAnswer(activityId, id);
  }
  const explanation = content.explanation ?? "";
  return (id) =>
    Promise.resolve(
      id === content.correctButtonId
        ? { correct: true, ...(explanation ? { explanation } : {}) }
        : { correct: false },
    );
}

/** Appends a fill-in activity (no accepted answers yet — a draft visitors do not see). */
export const createFillAnswerBlock = (
  pageId: string,
  content: FillAnswerContent = DEFAULT_FILL_ANSWER,
) =>
  apiCall<AdminFillAnswerBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "FILL_ANSWER", content }),
  });

export const updateFillAnswerBlock = (id: string, content: FillAnswerContent) =>
  apiCall<AdminFillAnswerBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

/** Asks the server whether the typed text is right; a wrong answer reveals nothing else. */
export const checkFillAnswer = (blockId: string, answer: string) =>
  apiCall<ActivityAnswerResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ answer }),
  });

export interface FillAnswerReveal {
  answer: string;
  explanation?: string;
}

/** The solution (first accepted answer + explanation) of a fill-in activity. */
export const revealFillAnswer = (blockId: string) =>
  apiCall<FillAnswerReveal>(`/lesson-page-blocks/${blockId}/reveal`, {
    method: "POST",
  });

/** Same rule as the server's FillAnswerContent.matchKey: trim, collapse spaces, NFC, lower-case. */
export function normalizeAnswer(text: string): string {
  return text.trim().replace(/\s+/g, " ").normalize("NFC").toLowerCase();
}

/**
 * The check and reveal for a fill-in activity: against the server for public content, or locally
 * when the content carries `answers` (admin content, i.e. the builder preview — no request).
 */
export function fillAnswerActions(
  blockId: string,
  content: FillAnswerPublicContent,
): {
  check: (typed: string) => Promise<ActivityAnswerResult>;
  reveal: () => Promise<FillAnswerReveal>;
} {
  const answers = content.answers;
  if (!answers) {
    return {
      check: (typed) => checkFillAnswer(blockId, typed),
      reveal: () => revealFillAnswer(blockId),
    };
  }
  const explanation = content.explanation ?? "";
  const withExplanation = explanation ? { explanation } : {};
  return {
    check: (typed) => {
      const key = normalizeAnswer(typed);
      const ok = key !== "" && answers.some((a) => normalizeAnswer(a) === key);
      return Promise.resolve(
        ok ? { correct: true, ...withExplanation } : { correct: false },
      );
    },
    reveal: () =>
      Promise.resolve({ answer: answers[0] ?? "", ...withExplanation }),
  };
}

/** Splits a prompt around its first `___` (the answer box); `inline` is false when there is none. */
export function splitPrompt(prompt: string): {
  before: string;
  after: string;
  inline: boolean;
} {
  const i = prompt.indexOf("___");
  if (i < 0) return { before: prompt, after: "", inline: false };
  return {
    before: prompt.slice(0, i),
    after: prompt.slice(i + 3),
    inline: true,
  };
}

export const updateBlock = (id: string, content: RichTextDoc) =>
  apiCall<AdminPageBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

/** Appends an empty group (its own row at the end of the page). */
export const createGroupBlock = (pageId: string) =>
  apiCall<AdminGroupBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "GROUP", content: {} }),
  });

/** Removes the group but keeps its elements as top-level rows; returns the page's blocks. */
export const ungroupBlock = (id: string) =>
  apiCall<AdminPageBlock[]>(`/admin/lesson-page-blocks/${id}/ungroup`, {
    method: "POST",
  });

export const deleteBlock = (id: string) =>
  apiCall<void>(`/admin/lesson-page-blocks/${id}`, { method: "DELETE" });

/** Groups blocks (already in reading order) into rows by their `row` number. */
export function groupIntoRows<T extends { row: number }>(blocks: T[]): T[][] {
  const rows: T[][] = [];
  let current = -1;
  for (const block of blocks) {
    if (rows.length === 0 || block.row !== current) {
      rows.push([]);
      current = block.row;
    }
    rows[rows.length - 1].push(block);
  }
  return rows;
}

/**
 * Saves the page's complete arrangement (top-level rows of block ids plus each group's children);
 * returns the page's top-level blocks in their new order.
 */
export const saveLayout = (
  pageId: string,
  rows: string[][],
  groups: Record<string, string[][]> = {},
) =>
  apiCall<AdminPageBlock[]>(`/admin/lesson-pages/${pageId}/blocks/layout`, {
    method: "PUT",
    body: JSON.stringify({ rows, groups }),
  });

/** Appends a true/false activity (no correct value yet — a draft visitors do not see). */
export const createTrueFalseBlock = (
  pageId: string,
  content: TrueFalseContent = DEFAULT_TRUE_FALSE,
) =>
  apiCall<AdminTrueFalseBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "TRUE_FALSE", content }),
  });

export const updateTrueFalseBlock = (id: string, content: TrueFalseContent) =>
  apiCall<AdminTrueFalseBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

/** Asks the server whether the choice is right; a wrong choice reveals nothing else. */
export const checkTrueFalse = (blockId: string, choice: boolean) =>
  apiCall<ActivityAnswerResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ choice }),
  });

/**
 * The check for a true/false activity: against the server for public content, or locally when the
 * content carries `correct` (admin content, i.e. the builder preview — no request).
 */
export function trueFalseChecker(
  blockId: string,
  content: TrueFalsePublicContent,
): (choice: boolean) => Promise<ActivityAnswerResult> {
  if (!("correct" in content)) {
    return (choice) => checkTrueFalse(blockId, choice);
  }
  const explanation = content.explanation ?? "";
  const withExplanation = explanation ? { explanation } : {};
  return (choice) =>
    Promise.resolve(
      content.correct === choice
        ? { correct: true, ...withExplanation }
        : { correct: false },
    );
}

/** Appends a drag-and-drop activity (no chips yet — a draft visitors do not see). */
export const createDragDropBlock = (
  pageId: string,
  content: DragDropContent = DEFAULT_DRAG_DROP,
) =>
  apiCall<AdminDragDropBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "DRAG_DROP", content }),
  });

export const updateDragDropBlock = (id: string, content: DragDropContent) =>
  apiCall<AdminDragDropBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

/** Asks the server whether the arrangement is right; a wrong one reveals nothing else. */
export const checkDragDrop = (
  blockId: string,
  placements: DragDropPlacements,
) =>
  apiCall<ActivityAnswerResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ placements }),
  });

/**
 * The check for a drag-and-drop activity: against the server for public content, or locally when the
 * content carries `blanks` (admin content, i.e. the builder preview — no request).
 */
export function dragDropChecker(
  blockId: string,
  content: DragDropPublicContent,
): (placements: DragDropPlacements) => Promise<ActivityAnswerResult> {
  const blanks = content.blanks;
  if (!blanks) {
    return (placements) => checkDragDrop(blockId, placements);
  }
  const explanation = content.explanation ?? "";
  const withExplanation = explanation ? { explanation } : {};
  return (placements) =>
    Promise.resolve(
      placements.length === blanks.length &&
        blanks.every((b, i) => {
          const placed = placements[i];
          return placed !== null && b.correctBankIds.includes(placed);
        })
        ? { correct: true, ...withExplanation }
        : { correct: false },
    );
}

/** Appends a linked drag-and-drop activity (an empty draft — visitors do not see it yet). */
export const createLinkedDragDropBlock = (
  pageId: string,
  content: LinkedDragDropContent = DEFAULT_LINKED_DRAG_DROP,
) =>
  apiCall<AdminLinkedDragDropBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "DRAG_DROP_LINKED", content }),
  });

export const updateLinkedDragDropBlock = (
  id: string,
  content: LinkedDragDropContent,
) =>
  apiCall<AdminLinkedDragDropBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

/** Asks the server whether the arrangement is right (one entry per target, in order). */
export const checkLinkedDragDrop = (
  blockId: string,
  placements: DragDropPlacements,
) =>
  apiCall<ActivityAnswerResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ placements }),
  });

/**
 * The check for a linked drag-and-drop activity: against the server for public content, or locally
 * when the content carries `targets` (admin content, i.e. the builder preview — no request).
 */
export function linkedDragDropChecker(
  blockId: string,
  content: LinkedDragDropPublicContent,
): (placements: DragDropPlacements) => Promise<ActivityAnswerResult> {
  const targets = content.targets;
  if (!targets) {
    return (placements) => checkLinkedDragDrop(blockId, placements);
  }
  const explanation = content.explanation ?? "";
  const withExplanation = explanation ? { explanation } : {};
  return (placements) =>
    Promise.resolve(
      placements.length === targets.length &&
        new Set(placements).size === placements.length &&
        targets.every((t, i) => {
          const placed = placements[i];
          return placed !== null && t.acceptedIds.includes(placed);
        })
        ? { correct: true, ...withExplanation }
        : { correct: false },
    );
}
