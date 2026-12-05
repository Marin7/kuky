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

export interface ButtonBlock {
  id: string;
  type: "BUTTON";
  row: number;
  content: ButtonBlockContent;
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

export type PageBlock = LeafBlock | GroupBlock;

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
export type AdminPageBlock = AdminLeafBlock | AdminGroupBlock;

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
