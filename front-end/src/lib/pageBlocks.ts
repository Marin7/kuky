// Page content blocks: up to 100 typed blocks (TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP) under a lesson page's title and
// description, arranged in rows of 1–6 (see lib/pageLayout.ts). TEXT content is a rich-text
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

/** The library clip of a block (spec 081; since spec 097 also on texts, pictures and text boxes). */
export interface BlockAudioRef {
  /** Sent on every save: null or absent removes the clip. */
  audioId?: string | null;
  /** The clip's version, in responses only (part of the playback URL). */
  audioVersion?: number;
}

export const IMAGE_TEXT_MAX_LENGTH = 200;

export interface TextBlock {
  id: string;
  type: "TEXT";
  /** 1-based row; blocks sharing a row sit side by side, in array order. */
  row: number;
  content: RichTextDoc & BlockAudioRef;
  /** Spec 077: set when the text is an item of a matching activity. */
  activityId?: string;
  activityRole?: LinkRole;
}

export interface ImageBlockContent extends BlockAudioRef {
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
  /**
   * Spec 077: set when the image is an item of a matching (or sort/classify) activity, with a role;
   * spec 088: set without a role when it is an answer of a choice activity.
   */
  activityId?: string;
  activityRole?: LinkRole;
}

// Button blocks. Color and size ids mirror the server's ButtonContent.java — keep identical.
export const BUTTON_LABEL_MAX_LENGTH = 40;
// "primary" (the site's colour), then one row per tone (pale, faded, bright, dark), each with the
// same BUTTON_COLOR_HUES hues in the same order: the picker shows them as a grid.
export const BUTTON_COLOR_HUES = 13;
export const BUTTON_COLORS = [
  "primary",
  "red-pale",
  "orange-pale",
  "amber-pale",
  "yellow-pale",
  "lime-pale",
  "green-pale",
  "turquoise-pale",
  "sky-pale",
  "blue-pale",
  "violet-pale",
  "pink-pale",
  "coral-pale",
  "slate-pale",
  "red-faded",
  "orange-faded",
  "amber-faded",
  "yellow-faded",
  "lime-faded",
  "green-faded",
  "turquoise-faded",
  "sky-faded",
  "blue-faded",
  "violet-faded",
  "pink-faded",
  "coral-faded",
  "slate-faded",
  "red-bright",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green-bright",
  "turquoise",
  "sky",
  "blue-bright",
  "violet-bright",
  "pink-bright",
  "coral",
  "slate-bright",
  "red",
  "orange-dark",
  "amber-dark",
  "yellow-dark",
  "lime-dark",
  "green",
  "turquoise-dark",
  "sky-dark",
  "blue",
  "violet",
  "pink",
  "coral-dark",
  "slate",
] as const;
export const BUTTON_SIZES = ["SMALL", "MEDIUM", "LARGE"] as const;
export type ButtonColor = (typeof BUTTON_COLORS)[number];
export type ButtonSize = (typeof BUTTON_SIZES)[number];

export interface ButtonBlockContent extends BlockAudioRef {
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
export type LinkRole =
  | "ITEM"
  | "TARGET"
  | "INPUT"
  | "BLANK"
  | "LEFT"
  | "RIGHT"
  | "SORT"
  | "CATEGORY"
  | "CLASSIFY_ITEM"
  | "FIND_ITEM";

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

export interface TextInputBlockContent extends BlockAudioRef {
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

// Flip cards (spec 080): an interactive card the visitor turns around. The front is a built-in icon
// or a library picture (plus an optional label); the back a short plain text or a library picture.
// Colours and sizes are the button palette. Nothing is secret and nothing is checked or stored: a
// card only has to be turned once before a signed-in learner can press Continuar. The icon ids and
// limits mirror the server's FlipCardContent.java — keep identical.
export const FLIP_CARD_ICONS = [
  "info",
  "lightbulb",
  "question",
  "book",
  "star",
  "eye",
  "message",
  "search",
  "sparkles",
  "puzzle",
] as const;
export type FlipCardIconId = (typeof FLIP_CARD_ICONS)[number];
export const FLIP_CARD_LABEL_MAX_LENGTH = 60;
export const FLIP_CARD_TEXT_MAX_LENGTH = 120;
export const FLIP_CARD_ALT_MAX_LENGTH = 200;

/** A side showing a library picture; `version` comes back from the server (part of the image URL). */
export interface FlipCardPicture {
  kind: "IMAGE";
  imageId: string;
  version?: number;
  alt: string;
}

export type FlipCardFront =
  | { kind: "ICON"; icon: FlipCardIconId; label: string }
  | (FlipCardPicture & { label: string });

export type FlipCardBack = { kind: "TEXT"; text: string } | FlipCardPicture;

export interface FlipCardContent extends BlockAudioRef {
  front: FlipCardFront;
  back: FlipCardBack;
  color: ButtonColor;
  size: ButtonSize;
}

export const DEFAULT_FLIP_CARD: FlipCardContent = {
  front: { kind: "ICON", icon: "lightbulb", label: "" },
  back: { kind: "TEXT", text: "" },
  color: "primary",
  size: "MEDIUM",
};

/** Same rule as the server's FlipCardContent.isComplete: only complete cards reach visitors. */
export function isFlipCardComplete(content: FlipCardContent): boolean {
  const frontOk =
    content.front.kind === "ICON" ||
    (content.front.kind === "IMAGE" && !!content.front.imageId);
  const backOk =
    content.back.kind === "TEXT"
      ? content.back.text.trim() !== ""
      : !!content.back.imageId;
  return frontOk && backOk;
}

export interface FlipCardBlock {
  id: string;
  type: "FLIP_CARD";
  row: number;
  content: FlipCardContent;
}

// Activity blocks (spec 069, reworked by 074): a top-level block that LINKS up to
// ACTIVITY_MAX_ANSWERS existing BUTTON or (spec 088) IMAGE blocks of the page as its answers
// (`answerIds`, in answer order, kinds mixed freely); the teacher marks one as correct
// (`correctButtonId` — the historical name, it may name an image). The answers stay ordinary blocks
// anywhere in the page layout. The limits mirror the server's ActivityContent.java — keep identical.
// The public lesson JSON carries only `prompt` on the activity and an `activityId` on each answer;
// `answerIds`, `explanation` and `correctButtonId` exist only in admin responses (the server
// checks answers, see checkActivityAnswer), and an activity with fewer than ACTIVITY_MIN_ANSWERS
// answers or no correct one is not delivered to visitors at all.
export const ACTIVITY_PROMPT_MAX_LENGTH = 300;
export const ACTIVITY_EXPLANATION_MAX_LENGTH = 300;
export const ACTIVITY_MIN_ANSWERS = 2;
export const ACTIVITY_MAX_ANSWERS = 4;

export interface ActivityPublicContent {
  prompt: string;
  /** The right answer plays its clip when chosen; no answer shows a sound icon. */
  soundOnCorrect?: boolean;
  /** Admin only — never present in public lesson data. */
  explanation?: string;
  /** Admin only — the linked answers (buttons or images), in order; never present in public lesson data. */
  answerIds?: string[];
  /** Admin only: the correct answer, button or image (null while none is marked) — never present in public lesson data. */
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
export type LeafBlock =
  | TextBlock
  | ImageBlock
  | ButtonBlock
  | TextInputBlock
  | FlipCardBlock;

// Group blocks: a top-level container holding up to GROUP_MAX_CHILDREN leaf blocks (the constant
// lives in lib/pageLayout.ts, mirroring PageLayout.MAX_GROUP_CHILDREN in the back-end), placed
// in rows of up to 2 inside a frame (`row` is 1-based inside the group). Groups never nest.
export interface GroupBlock {
  id: string;
  type: "GROUP";
  row: number;
  content: Record<string, never>;
  children: LeafBlock[];
  /** Spec 087: set when the group is a category of a playable classify activity (role "CATEGORY"). */
  activityId?: string;
  activityRole?: LinkRole;
}

// Fill-in-the-answer blocks (spec 070, linked since spec 076): a top-level, childless activity whose
// answer box is an existing TEXT_INPUT block of the page (`inputId`), anywhere in the layout. The visitor types the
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
  /** The linked TEXT_INPUT block visitors type in (spec 076); `null` while none is linked. */
  inputId: string | null;
  answers: string[];
  explanation: string;
}

export const DEFAULT_FILL_ANSWER: FillAnswerContent = {
  prompt: "",
  inputId: null,
  answers: [],
  explanation: "",
};

/** Why a fill-in activity cannot be shown to visitors yet; empty when it is playable. */
export function fillAnswerMissing(
  content: FillAnswerContent,
  textInputIds: Set<string>,
): ("answers" | "input")[] {
  const missing: ("answers" | "input")[] = [];
  if (content.answers.length === 0) missing.push("answers");
  if (content.inputId === null || !textInputIds.has(content.inputId)) {
    missing.push("input");
  }
  return missing;
}

export interface FillAnswerBlock {
  id: string;
  type: "FILL_ANSWER";
  row: number;
  content: FillAnswerPublicContent;
}

/** The item placed in each target (`null` = empty), in target order. */
export type DragDropPlacements = (string | null)[];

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
  /** Every item is checked as soon as it is placed, and its clip plays when it is right. */
  instant?: boolean;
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

// Multi-blank blocks (spec 076-multi-blank): a top-level, childless activity that LINKS existing TEXT_INPUT blocks of
// the page as its blanks (anywhere in the layout — typically beside text blocks forming the sentence), each with the
// answers accepted for it, in check order. The limits mirror the server's MultiBlankContent.java — keep identical.
// The public lesson JSON carries `prompt` and `blankIds` (the existing linked boxes, in check order); `blanks` and
// `explanation` exist only in admin responses (the server checks, see checkMultiBlank), and a block with no
// existing linked box is not delivered at all. Each linked box carries `activityId` + `activityRole: "BLANK"`.
export const MULTI_BLANK_PROMPT_MAX_LENGTH = 300;
export const MULTI_BLANK_MAX_BLANKS = 10;
export const MULTI_BLANK_MAX_ACCEPTED = 10;
export const MULTI_BLANK_ANSWER_MAX_LENGTH = 100;
export const MULTI_BLANK_EXPLANATION_MAX_LENGTH = 300;

export interface MultiBlankBlank {
  inputId: string;
  acceptedAnswers: string[];
}

export interface MultiBlankPublicContent {
  prompt: string;
  /** Public only: the existing linked boxes, in check order. */
  blankIds?: string[];
  /** Admin only — never present in public lesson data. */
  blanks?: MultiBlankBlank[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface MultiBlankContent extends MultiBlankPublicContent {
  blanks: MultiBlankBlank[];
  explanation: string;
}

export const DEFAULT_MULTI_BLANK: MultiBlankContent = {
  prompt: "",
  blanks: [],
  explanation: "",
};

export interface MultiBlankBlock {
  id: string;
  type: "MULTI_BLANK";
  row: number;
  content: MultiBlankPublicContent;
}

/** Why a multi-blank block cannot be shown to visitors yet; empty when it is playable. */
export function multiBlankMissing(
  content: MultiBlankContent,
  textInputIds: Set<string>,
): ("blanks" | "inputs")[] {
  if (content.blanks.length === 0) return ["blanks"];
  return content.blanks.some((b) => textInputIds.has(b.inputId))
    ? []
    : ["inputs"];
}

// Matching blocks (spec 077): a top-level, childless activity that LINKS existing BUTTON, TEXT and IMAGE blocks of
// the page as left and right items (a side may mix types), plus a one-to-one answer key (`pairs`). The limits mirror
// the server's MatchingContent.java — keep identical. The public lesson JSON carries `prompt` and the existing
// `leftIds` / `rightIds` (in check order); `pairs` and `explanation` exist only in admin responses (the server
// checks and reveals, see checkMatching / revealMatching), and a non-playable block is not delivered at all. Each
// linked block carries `activityId` + `activityRole: "LEFT" | "RIGHT"`.
export const MATCHING_PROMPT_MAX_LENGTH = 300;
export const MATCHING_EXPLANATION_MAX_LENGTH = 300;
export const MATCHING_MIN_LEFT = 2;
export const MATCHING_MAX_ITEMS = 10;
/** Wrong checks (in the current visit) before "Mostrar respuesta" appears. Page behaviour only. */
export const MATCHING_WRONG_TRIES_TO_REVEAL = 3;
/** The block types that can be matching items (the server's MatchingContent.ITEM_TYPES). */
export const MATCHING_ITEM_TYPES = ["BUTTON", "TEXT", "IMAGE"] as const;

export interface MatchingPair {
  leftId: string;
  rightId: string;
}

export interface MatchingPublicContent {
  prompt: string;
  /** Public: the existing left items, in check order. Admin: every linked id. */
  leftIds?: string[];
  rightIds?: string[];
  /** Admin only — never present in public lesson data. */
  pairs?: MatchingPair[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface MatchingContent extends MatchingPublicContent {
  leftIds: string[];
  rightIds: string[];
  pairs: MatchingPair[];
  explanation: string;
}

export const DEFAULT_MATCHING: MatchingContent = {
  prompt: "",
  explanation: "",
  leftIds: [],
  rightIds: [],
  pairs: [],
};

export interface MatchingBlock {
  id: string;
  type: "MATCHING";
  row: number;
  content: MatchingPublicContent;
}

/** The right item paired with `leftId` in an admin content, if any. */
export const pairedRightOf = (content: MatchingContent, leftId: string) =>
  content.pairs.find((p) => p.leftId === leftId)?.rightId;

/**
 * Why a matching block cannot be shown to visitors yet; empty when it is playable. `existingIds` are the ids of
 * the page's BUTTON, TEXT and IMAGE blocks (a deleted item no longer counts).
 */
export function matchingMissing(
  content: MatchingContent,
  existingIds: Set<string>,
): ("left" | "pairs")[] {
  const left = content.leftIds.filter((id) => existingIds.has(id));
  if (left.length < MATCHING_MIN_LEFT) return ["left"];
  const right = new Set(content.rightIds.filter((id) => existingIds.has(id)));
  return left.every((id) => {
    const r = pairedRightOf(content, id);
    return r !== undefined && right.has(r);
  })
    ? []
    : ["pairs"];
}

// Sort blocks (spec 086): a top-level, childless activity that LINKS existing BUTTON, TEXT and IMAGE blocks of the
// page and lists them in their correct order (`itemIds`). The blocks stay where the teacher placed them: their
// places, in page reading order, are the positions. The public lesson JSON shows the linked blocks SHUFFLED among
// those places (never the correct arrangement) and carries `prompt` + `slotIds` (the ids as first shown, in
// position order); `itemIds` and `explanation` exist only in admin responses. Each shown block carries
// `activityId` + `activityRole: "SORT"`. The limits mirror the server's SortContent.java — keep identical.
export const SORT_PROMPT_MAX_LENGTH = 300;
export const SORT_EXPLANATION_MAX_LENGTH = 300;
export const SORT_MIN_ITEMS = 2;
export const SORT_MAX_ITEMS = 10;
/** Wrong checks (in the current visit) before "Mostrar respuesta" appears. Page behaviour only. */
export const SORT_WRONG_TRIES_TO_REVEAL = 3;
/** The block types that can be sort items (the server's SortContent.ITEM_TYPES). */
export const SORT_ITEM_TYPES = ["BUTTON", "TEXT", "IMAGE"] as const;

export interface SortPublicContent {
  prompt: string;
  /** Public (and preview): the item shown in each position as first delivered, in position order. */
  slotIds?: string[];
  /** Each item also shows arrows that swap it with the previous or next one. */
  arrows?: boolean;
  /** Admin only — the linked items in correct order; never present in public lesson data. */
  itemIds?: string[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface SortContent extends SortPublicContent {
  itemIds: string[];
  explanation: string;
}

export const DEFAULT_SORT: SortContent = {
  prompt: "",
  explanation: "",
  itemIds: [],
};

export interface SortBlock {
  id: string;
  type: "SORT";
  row: number;
  content: SortPublicContent;
}

// Classify blocks (spec 087): a top-level, childless activity that LINKS existing GROUP blocks of the page as its
// categories (`categoryIds`, display order) and existing BUTTON, TEXT and IMAGE blocks as its items (`items`, each
// with the category it belongs to, `null` while authoring). Learners drag the items into the groups. The public
// lesson JSON carries `prompt`, `categoryIds` and `itemIds` (the items in page reading order) — never `items` or
// `explanation`; category groups carry `activityRole: "CATEGORY"` and items `"CLASSIFY_ITEM"`. The limits mirror
// the server's ClassifyContent.java — keep identical.
export const CLASSIFY_PROMPT_MAX_LENGTH = 300;
export const CLASSIFY_EXPLANATION_MAX_LENGTH = 300;
export const CLASSIFY_MIN_CATEGORIES = 2;
export const CLASSIFY_MAX_CATEGORIES = 6;
export const CLASSIFY_MIN_ITEMS = 2;
export const CLASSIFY_MAX_ITEMS = 10;
/** Wrong checks (in the current visit) before "Mostrar respuesta" appears. Page behaviour only. */
export const CLASSIFY_WRONG_TRIES_TO_REVEAL = 3;
/** The block types that can be classify items (the server's ClassifyContent.ITEM_TYPES). */
export const CLASSIFY_ITEM_TYPES = ["BUTTON", "TEXT", "IMAGE"] as const;

export interface ClassifyItemLink {
  id: string;
  /** The category GROUP the item belongs to; null while the teacher has not chosen one. */
  categoryId: string | null;
}

export interface ClassifyPublicContent {
  prompt: string;
  /** The existing categories in display order (public and preview). */
  categoryIds?: string[];
  /** Public (and preview): the existing items in page reading order — the order of check/reveal. */
  itemIds?: string[];
  /** Admin only — never present in public lesson data. */
  items?: ClassifyItemLink[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface ClassifyContent extends ClassifyPublicContent {
  categoryIds: string[];
  items: ClassifyItemLink[];
  explanation: string;
}

export const DEFAULT_CLASSIFY: ClassifyContent = {
  prompt: "",
  explanation: "",
  categoryIds: [],
  items: [],
};

export interface ClassifyBlock {
  id: string;
  type: "CLASSIFY";
  row: number;
  content: ClassifyPublicContent;
}

// Find-the-errors blocks (spec 089): a top-level, childless activity that LINKS existing BUTTON, TEXT and IMAGE
// blocks of the page as its items (`items`, teacher order), each marked wrong or correct, a wrong one with an
// optional correction. The blocks stay where the teacher placed them; learners mark as many as there are errors.
// The public lesson JSON carries `prompt`, `errorCount` and `itemIds` (the existing items in page reading order) —
// never `items` or `explanation`; each item carries `activityId` + `activityRole: "FIND_ITEM"`. Items are judged
// by block identity. The limits mirror the server's FindErrorsContent.java — keep identical.
export const FIND_ERRORS_PROMPT_MAX_LENGTH = 300;
export const FIND_ERRORS_EXPLANATION_MAX_LENGTH = 300;
export const FIND_ERRORS_CORRECTION_MAX_LENGTH = 100;
export const FIND_ERRORS_MIN_ITEMS = 2;
export const FIND_ERRORS_MAX_ITEMS = 20;
/** Wrong checks (in the current visit) before "Mostrar respuesta" appears. Page behaviour only. */
export const FIND_ERRORS_WRONG_TRIES_TO_REVEAL = 3;
/** The block types that can be items (the server's FindErrorsContent.ITEM_TYPES). */
export const FIND_ERRORS_ITEM_TYPES = ["BUTTON", "TEXT", "IMAGE"] as const;

export interface FindErrorsItemLink {
  id: string;
  /** True when the block is one of the errors. */
  wrong: boolean;
  /** Shown beside a wrong block once solved or revealed; "" = none (always "" for a correct block). */
  correction: string;
}

export interface FindErrorsPublicContent {
  prompt: string;
  /** Public (and preview): how many of the items are errors — the number of marks a learner makes. */
  errorCount?: number;
  /** Public (and preview): the existing items in page reading order. */
  itemIds?: string[];
  /** Admin only — never present in public lesson data. */
  items?: FindErrorsItemLink[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface FindErrorsContent extends FindErrorsPublicContent {
  items: FindErrorsItemLink[];
  explanation: string;
}

export const DEFAULT_FIND_ERRORS: FindErrorsContent = {
  prompt: "",
  explanation: "",
  items: [],
};

export interface FindErrorsBlock {
  id: string;
  type: "FIND_ERRORS";
  row: number;
  content: FindErrorsPublicContent;
}

// Chat blocks (spec 098): a top-level, childless activity that links nothing — the whole conversation is its content.
// The public lesson JSON carries `prompt`, `contact`, `hasAudio` and `opening` (the messages up to the first one that
// expects a reply); the following ones arrive with each right reply, never earlier. A message is told by its `step`,
// its 0-based position. The limits mirror the server's ChatContent.java — keep identical.
export const CHAT_PROMPT_MAX_LENGTH = 300;
export const CHAT_EXPLANATION_MAX_LENGTH = 300;
export const CHAT_CONTACT_MAX_LENGTH = 40;
export const CHAT_MAX_MESSAGES = 10;
export const CHAT_MESSAGE_MAX_LENGTH = 300;
export const CHAT_OPTIONS = 3;
export const CHAT_OPTION_MAX_LENGTH = 100;
export const CHAT_MAX_ANSWERS = 5;
export const CHAT_ANSWER_MAX_LENGTH = 100;
/** Wrong tries at one written reply before "Mostrar respuesta" appears. Page behaviour only. */
export const CHAT_WRONG_TRIES_TO_REVEAL = 3;

/** A message as learners get it: a text or a clip. */
export interface ChatPublicMessage {
  step: number;
  text?: string;
  audioId?: string;
  audioVersion?: number;
  reply: { kind: "OPTIONS"; options: string[] } | { kind: "TEXT" } | null;
}

export type ChatReply =
  | {
      kind: "OPTIONS";
      options: string[];
      /** 0-based; null = not chosen yet. */
      correct: number | null;
    }
  | { kind: "TEXT"; answers: string[] };

/** A message as the teacher writes it. `text` is "" for an audio message. */
export interface ChatMessage {
  text: string;
  audioId: string | null;
  audioVersion?: number;
  reply: ChatReply | null;
}

/** What a chat and a scene (spec 099) have in common; they differ in who speaks. */
export interface ConversationContent {
  prompt: string;
  /** Public (and preview): some message, maybe a later one, is audio. */
  hasAudio?: boolean;
  /** Public (and preview). */
  opening?: ChatPublicMessage[];
  /** Admin only — never present in public lesson data. */
  messages?: ChatMessage[];
  /** Admin only — never present in public lesson data. */
  explanation?: string;
}

export interface ChatPublicContent extends ConversationContent {
  contact?: string;
}

export interface ChatContent extends ChatPublicContent {
  contact: string;
  messages: ChatMessage[];
  explanation: string;
}

export const DEFAULT_CHAT: ChatContent = {
  prompt: "",
  explanation: "",
  contact: "",
  messages: [],
};

export interface ChatBlock {
  id: string;
  type: "CHAT";
  row: number;
  content: ChatPublicContent;
}

// Scene blocks (spec 099): a face-to-face conversation with one of the course's characters. Everything but who speaks
// is a chat's: messages, limits, replies, segments. The names mirror the server's SceneContent.java.
export const SCENE_CHARACTERS = ["Paula", "Martin", "Chica"] as const;
export type SceneCharacterName = (typeof SCENE_CHARACTERS)[number];

export interface ScenePublicContent extends ConversationContent {
  character: SceneCharacterName;
}

export interface SceneContent extends ScenePublicContent {
  messages: ChatMessage[];
  explanation: string;
}

export const DEFAULT_SCENE: SceneContent = {
  prompt: "",
  explanation: "",
  character: "Paula",
  messages: [],
};

export interface SceneBlock {
  id: string;
  type: "SCENE";
  row: number;
  content: ScenePublicContent;
}

export type PageBlock =
  | ChatBlock
  | SceneBlock
  | FindErrorsBlock
  | SortBlock
  | ClassifyBlock
  | LeafBlock
  | GroupBlock
  | ActivityBlock
  | FillAnswerBlock
  | MultiBlankBlock
  | MatchingBlock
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
export type AdminFlipCardBlock = FlipCardBlock & AdminBlockFields;
export type AdminLeafBlock =
  | AdminTextBlock
  | AdminImageBlock
  | AdminButtonBlock
  | AdminTextInputBlock
  | AdminFlipCardBlock;
export type AdminGroupBlock = Omit<GroupBlock, "children"> &
  AdminBlockFields & { children: AdminLeafBlock[] };
export type AdminActivityBlock = Omit<ActivityBlock, "content"> &
  AdminBlockFields & { content: ActivityContent };
export type AdminFillAnswerBlock = Omit<FillAnswerBlock, "content"> &
  AdminBlockFields & { content: FillAnswerContent };
export type AdminMultiBlankBlock = Omit<MultiBlankBlock, "content"> &
  AdminBlockFields & { content: MultiBlankContent };
export type AdminLinkedDragDropBlock = Omit<LinkedDragDropBlock, "content"> &
  AdminBlockFields & { content: LinkedDragDropContent };
export type AdminMatchingBlock = Omit<MatchingBlock, "content"> &
  AdminBlockFields & { content: MatchingContent };
export type AdminSortBlock = Omit<SortBlock, "content"> &
  AdminBlockFields & { content: SortContent };
export type AdminClassifyBlock = Omit<ClassifyBlock, "content"> &
  AdminBlockFields & { content: ClassifyContent };
export type AdminFindErrorsBlock = Omit<FindErrorsBlock, "content"> &
  AdminBlockFields & { content: FindErrorsContent };
export type AdminChatBlock = Omit<ChatBlock, "content"> &
  AdminBlockFields & { content: ChatContent };
export type AdminSceneBlock = Omit<SceneBlock, "content"> &
  AdminBlockFields & { content: SceneContent };
export type AdminPageBlock =
  | AdminChatBlock
  | AdminSceneBlock
  | AdminFindErrorsBlock
  | AdminSortBlock
  | AdminClassifyBlock
  | AdminLeafBlock
  | AdminGroupBlock
  | AdminActivityBlock
  | AdminFillAnswerBlock
  | AdminMultiBlankBlock
  | AdminMatchingBlock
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
  content: RichTextDoc & BlockAudioRef,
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
  content: { alt: string; caption: string } & BlockAudioRef,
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

export const createFlipCardBlock = (
  pageId: string,
  content: FlipCardContent = DEFAULT_FLIP_CARD,
  parentId?: string,
) =>
  apiCall<AdminFlipCardBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "FLIP_CARD", content, parentId }),
  });

/** Saves a card; picture sides send only `imageId` + `alt` (the server returns the version). */
export const updateFlipCardBlock = (id: string, content: FlipCardContent) =>
  apiCall<AdminFlipCardBlock>(`/admin/lesson-page-blocks/${id}`, {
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
  /** Right/wrong per target; only for an instant linked drag-and-drop activity. */
  results?: boolean[];
  /** Present only for a correct answer, and only when the teacher wrote one. */
  explanation?: string;
}

/**
 * The activity a visitor is answering is no longer in the published page (spec 079: the teacher
 * published a version without it, or changed it so it is not playable): the server answers
 * `LESSON_PAGE_BLOCK_NOT_FOUND`. The views then say the activity changed and suggest a reload.
 */
export const isActivityGone = (e: unknown): boolean =>
  (e as ApiError | null | undefined)?.error === "LESSON_PAGE_BLOCK_NOT_FOUND";

/**
 * Asks the server whether an answer (a linked button or image) is the right one; a wrong answer
 * reveals nothing else. Sends `answerId` (spec 088; the server still accepts the older `buttonId`).
 */
export const checkActivityAnswer = (activityId: string, answerId: string) =>
  apiCall<ActivityAnswerResult>(`/lesson-page-blocks/${activityId}/check`, {
    method: "POST",
    body: JSON.stringify({ answerId }),
  });

/**
 * The answer check for an activity: against the server for public content, or locally when the
 * content carries `correctButtonId` (admin content, i.e. the builder preview — no request needed).
 */
export function activityChecker(
  activityId: string,
  content: ActivityPublicContent,
): (answerId: string) => Promise<ActivityAnswerResult> {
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

export const updateBlock = (id: string, content: RichTextDoc & BlockAudioRef) =>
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
  return (placements) => {
    const results = targets.map((t, i) => {
      const placed = placements[i] ?? null;
      return (
        placed !== null &&
        t.acceptedIds.includes(placed) &&
        placements.indexOf(placed) === i
      );
    });
    const perTarget = content.instant ? { results } : {};
    return Promise.resolve(
      placements.length === targets.length && !results.includes(false)
        ? { correct: true, ...perTarget, ...withExplanation }
        : { correct: false, ...perTarget },
    );
  };
}

/** Appends a multi-blank activity (an empty draft with nothing linked — visitors do not see it). */
export const createMultiBlankBlock = (
  pageId: string,
  content: MultiBlankContent = DEFAULT_MULTI_BLANK,
) =>
  apiCall<AdminMultiBlankBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "MULTI_BLANK", content }),
  });

export const updateMultiBlankBlock = (id: string, content: MultiBlankContent) =>
  apiCall<AdminMultiBlankBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export interface MultiBlankResult {
  correct: boolean;
  /** Right/wrong per linked box, in `blankIds` order. */
  results: boolean[];
  /** Present only when every box is right and the teacher wrote one. */
  explanation?: string;
}

/** Asks the server which of the typed answers (one per linked box, in order) are right. */
export const checkMultiBlank = (blockId: string, answers: string[]) =>
  apiCall<MultiBlankResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });

/**
 * The check for a multi-blank block: against the server for public content, or locally when the
 * content carries `blanks` (admin content, i.e. the builder preview — no request; the caller has
 * already dropped the blanks whose box no longer exists).
 */
export function multiBlankCheck(
  blockId: string,
  content: MultiBlankPublicContent,
): (answers: string[]) => Promise<MultiBlankResult> {
  const blanks = content.blanks;
  if (!blanks) return (answers) => checkMultiBlank(blockId, answers);
  const explanation = content.explanation ?? "";
  return (answers) => {
    const results = blanks.map((blank, i) => {
      const key = normalizeAnswer(answers[i] ?? "");
      return (
        key !== "" &&
        (answers[i] ?? "").length <= 500 &&
        blank.acceptedAnswers.some((a) => normalizeAnswer(a) === key)
      );
    });
    const correct = results.length > 0 && results.every(Boolean);
    return Promise.resolve({
      correct,
      results,
      ...(correct && explanation ? { explanation } : {}),
    });
  };
}

/** Appends a matching activity (an empty draft with nothing linked — visitors do not see it). */
export const createMatchingBlock = (
  pageId: string,
  content: MatchingContent = DEFAULT_MATCHING,
) =>
  apiCall<AdminMatchingBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "MATCHING", content }),
  });

export const updateMatchingBlock = (id: string, content: MatchingContent) =>
  apiCall<AdminMatchingBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export interface MatchingResult {
  correct: boolean;
  /** Right/wrong per left item, in `leftIds` order. */
  results: boolean[];
  /** Present only when every pair is right and the teacher wrote one. */
  explanation?: string;
}

export interface MatchingReveal {
  /** The correct right item per left item, in `leftIds` order. */
  pairs: string[];
  explanation?: string;
}

/** Asks the server which pairs (right item id or null per left item, in order) are right. */
export const checkMatching = (blockId: string, pairs: (string | null)[]) =>
  apiCall<MatchingResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ pairs }),
  });

export const revealMatching = (blockId: string) =>
  apiCall<MatchingReveal>(`/lesson-page-blocks/${blockId}/reveal`, {
    method: "POST",
  });

/**
 * The check and reveal for a matching block: against the server for public content, or locally when the
 * content carries `pairs` (admin content, i.e. the builder preview — no request; the caller has already
 * dropped the items that no longer exist).
 */
export function matchingActions(
  blockId: string,
  content: MatchingPublicContent,
): {
  check: (pairs: (string | null)[]) => Promise<MatchingResult>;
  reveal: () => Promise<MatchingReveal>;
} {
  const pairs = content.pairs;
  const left = content.leftIds ?? [];
  if (!pairs) {
    return {
      check: (given) => checkMatching(blockId, given),
      reveal: () => revealMatching(blockId),
    };
  }
  const key = (leftId: string) =>
    pairs.find((p) => p.leftId === leftId)?.rightId;
  const explanation = content.explanation ?? "";
  const withExplanation = explanation ? { explanation } : {};
  return {
    check: (given) => {
      const results = left.map((l, i) => {
        const g = given[i];
        return g != null && g === key(l);
      });
      const correct = results.length > 0 && results.every(Boolean);
      return Promise.resolve({
        correct,
        results,
        ...(correct ? withExplanation : {}),
      });
    },
    reveal: () =>
      Promise.resolve({
        pairs: left.map((l) => key(l) ?? ""),
        ...withExplanation,
      }),
  };
}

/** Appends a sort activity (an empty draft with nothing linked — visitors do not see it). */
export const createSortBlock = (
  pageId: string,
  content: SortContent = DEFAULT_SORT,
) =>
  apiCall<AdminSortBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "SORT", content }),
  });

export const updateSortBlock = (id: string, content: SortContent) =>
  apiCall<AdminSortBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export interface SortResult {
  correct: boolean;
  /** Right/wrong per position, in position order. */
  results: boolean[];
  /** Present only when every position is right and the teacher wrote one. */
  explanation?: string;
}

export interface SortReveal {
  /** The items in correct order (the item that belongs in each position). */
  order: string[];
  explanation?: string;
}

/** Asks the server which positions hold the right item (`order`: item id shown in each position). */
export const checkSort = (blockId: string, order: string[]) =>
  apiCall<SortResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ order }),
  });

export const revealSort = (blockId: string) =>
  apiCall<SortReveal>(`/lesson-page-blocks/${blockId}/reveal`, {
    method: "POST",
  });

/** Appends a find-the-errors activity (an empty draft with nothing linked — visitors do not see it). */
export const createFindErrorsBlock = (
  pageId: string,
  content: FindErrorsContent = DEFAULT_FIND_ERRORS,
) =>
  apiCall<AdminFindErrorsBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "FIND_ERRORS", content }),
  });

export const updateFindErrorsBlock = (id: string, content: FindErrorsContent) =>
  apiCall<AdminFindErrorsBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export interface FindErrorsResult {
  correct: boolean;
  /** Right/wrong per marked block, in the order they were sent — never about unmarked blocks. */
  results: boolean[];
  /** Present only when every mark is right and the teacher wrote one. */
  explanation?: string;
  /** Present only when every mark is right: error block id → correction (non-empty ones). */
  corrections?: Record<string, string>;
}

export interface FindErrorsReveal {
  /** The error blocks, in page reading order. */
  errorIds: string[];
  corrections?: Record<string, string>;
  explanation?: string;
}

/** Asks the server whether the marked blocks are the errors (`selected`: as many as there are errors). */
export const checkFindErrors = (blockId: string, selected: string[]) =>
  apiCall<FindErrorsResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ selected }),
  });

export const revealFindErrors = (blockId: string) =>
  apiCall<FindErrorsReveal>(`/lesson-page-blocks/${blockId}/reveal`, {
    method: "POST",
  });

/** Appends a chat (an empty draft — visitors do not see it). */
export const createChatBlock = (
  pageId: string,
  content: ChatContent = DEFAULT_CHAT,
) =>
  apiCall<AdminChatBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "CHAT", content }),
  });

export const updateChatBlock = (id: string, content: ChatContent) =>
  apiCall<AdminChatBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

/** Appends a scene (an empty draft — visitors do not see it). */
export const createSceneBlock = (
  pageId: string,
  content: SceneContent = DEFAULT_SCENE,
) =>
  apiCall<AdminSceneBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "SCENE", content }),
  });

export const updateSceneBlock = (id: string, content: SceneContent) =>
  apiCall<AdminSceneBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export type ChatReplyInput = { option: number } | { answer: string };

export interface ChatResult {
  correct: boolean;
  /** Only for a right reply: the messages that follow it, possibly none. */
  next?: ChatPublicMessage[];
  /** Only once nothing more is asked, and only when the teacher wrote one. */
  explanation?: string;
}

export interface ChatReveal {
  answer: string;
  next?: ChatPublicMessage[];
  explanation?: string;
}

/** Asks the server whether this is the right reply to the message at `step`. */
export const checkChat = (
  blockId: string,
  step: number,
  reply: ChatReplyInput,
) =>
  apiCall<ChatResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ step, ...reply }),
  });

export const revealChat = (blockId: string, step: number) =>
  apiCall<ChatReveal>(`/lesson-page-blocks/${blockId}/reveal`, {
    method: "POST",
    body: JSON.stringify({ step }),
  });

/** Appends a classify activity (an empty draft with nothing linked — visitors do not see it). */
export const createClassifyBlock = (
  pageId: string,
  content: ClassifyContent = DEFAULT_CLASSIFY,
) =>
  apiCall<AdminClassifyBlock>(`/admin/lesson-pages/${pageId}/blocks`, {
    method: "POST",
    body: JSON.stringify({ type: "CLASSIFY", content }),
  });

export const updateClassifyBlock = (id: string, content: ClassifyContent) =>
  apiCall<AdminClassifyBlock>(`/admin/lesson-page-blocks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });

export interface ClassifyResult {
  correct: boolean;
  /** Right/wrong per item, in the public `itemIds` order. */
  results: boolean[];
  /** Present only when every item is right and the teacher wrote one. */
  explanation?: string;
}

export interface ClassifyReveal {
  /** The correct category of each item, in the public `itemIds` order. */
  assignments: string[];
  explanation?: string;
}

/** Asks the server which items sit in their right category (`assignments`: category per item, `itemIds` order). */
export const checkClassify = (blockId: string, assignments: string[]) =>
  apiCall<ClassifyResult>(`/lesson-page-blocks/${blockId}/check`, {
    method: "POST",
    body: JSON.stringify({ assignments }),
  });

export const revealClassify = (blockId: string) =>
  apiCall<ClassifyReveal>(`/lesson-page-blocks/${blockId}/reveal`, {
    method: "POST",
  });

/** The visible text of a rich-text document, paragraphs and lines joined by single spaces. */
export function richTextPlain(node: RichTextNode | RichTextDoc): string {
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? [])
    .map(richTextPlain)
    .join(node.type === "doc" || node.type.endsWith("List") ? " " : "")
    .replace(/\s+/g, " ")
    .trim();
}
