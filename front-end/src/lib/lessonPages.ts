// Lesson pages: an ordered list (0..50) of pages, each with a title and a short description,
// inside every lesson. The public view comes from one endpoint that returns the lesson plus all
// its pages; the admin calls are teacher-only (/api/v1/admin/**), cookie-authenticated.
import { API_ORIGIN } from "@/lib/api";
import type { ApiError, LessonKind } from "@/lib/lessons";
import type { PageBlock } from "@/lib/pageBlocks";
import type { VocabularyWord } from "@/lib/vocabulary";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const LESSON_PAGE_TITLE_MAX = 100;
export const LESSON_PAGE_DESCRIPTION_MAX = 300;
export const LESSON_PAGE_MAX = 50;

/**
 * Spec 085: how a page is presented — the scrolling page (default) or a fixed 16:9 slide scaled to fit
 * the screen. Called "presentation" because "layout" already means the arrangement of blocks in rows.
 */
export type PagePresentation = "FLOW" | "SLIDE";

/** Public view of a page (title, optional description, its content blocks and its vocabulary). */
export interface LessonPage {
  id: string;
  title: string;
  description: string;
  blocks: PageBlock[];
  /** Spec 084: the published vocabulary list, in order (empty when none). */
  vocabulary: VocabularyWord[];
  /** Spec 085: the published presentation. */
  presentation: PagePresentation;
}

export interface LessonView {
  lesson: {
    id: string;
    title: string;
    description: string;
    kind: LessonKind;
    unitId: string;
    unitTitle: string;
    courseId: string;
    courseName: string;
    /** Next lesson of the unit that has pages; null → "Continuar" leads to the unit page (spec 078). */
    nextLessonId: string | null;
  };
  pages: LessonPage[];
}

/**
 * Publication state of a page (spec 079): never published (invisible to visitors), published with
 * nothing saved since, or published with saved draft changes visitors do not see yet.
 */
export type LessonPageStatus = "DRAFT" | "PUBLISHED" | "CHANGED";

/** A page for the teacher: its DRAFT title/description plus its publication state. */
export interface AdminLessonPage {
  id: string;
  title: string;
  description: string;
  lessonId: string;
  lessonKind: LessonKind;
  /** 1-based. */
  position: number;
  createdAt: string;
  updatedAt: string;
  status: LessonPageStatus;
  /** Last publish time; null while the page has never been published. */
  publishedAt: string | null;
  /** Spec 084: the DRAFT vocabulary list, in order. */
  vocabulary: VocabularyWord[];
  /** Spec 085: the DRAFT presentation. */
  presentation: PagePresentation;
}

/** Teacher-only "Vista previa": one page's draft in the public shape, with full (admin) block content. */
export interface LessonPagePreview {
  id: string;
  title: string;
  description: string;
  lessonId: string;
  lessonTitle: string;
  blocks: PageBlock[];
  /** Spec 084: the draft vocabulary list. */
  vocabulary: VocabularyWord[];
  /** Spec 085: the draft presentation. */
  presentation: PagePresentation;
}

export interface LessonPageInput {
  title: string;
  description: string;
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

export const getLessonView = (lessonId: string) =>
  apiCall<LessonView>(`/lessons/${lessonId}`);

export const getLessonPage = (id: string) =>
  apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}`);

export const getAdminLessonPages = (lessonId: string) =>
  apiCall<AdminLessonPage[]>(`/admin/lessons/${lessonId}/pages`);

export const createLessonPage = (lessonId: string, input: LessonPageInput) =>
  apiCall<AdminLessonPage>(`/admin/lessons/${lessonId}/pages`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateLessonPage = (id: string, input: LessonPageInput) =>
  apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

export const reorderLessonPages = (lessonId: string, orderedIds: string[]) =>
  apiCall<AdminLessonPage[]>(`/admin/lessons/${lessonId}/pages/order`, {
    method: "PUT",
    body: JSON.stringify({ orderedIds }),
  });

export const deleteLessonPage = (id: string) =>
  apiCall<void>(`/admin/lesson-pages/${id}`, { method: "DELETE" });

/** Makes the saved draft the version visitors see (spec 079). */
export const publishLessonPage = (id: string) =>
  apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}/publish`, {
    method: "POST",
  });

/** Resets the draft to the published version (409 LESSON_PAGE_NOT_PUBLISHED if never published). */
export const discardLessonPageChanges = (id: string) =>
  apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}/discard`, {
    method: "POST",
  });

export const getLessonPagePreview = (id: string) =>
  apiCall<LessonPagePreview>(`/admin/lesson-pages/${id}/preview`);

/**
 * Spec 084: replaces the page's DRAFT vocabulary list with `words` (the complete list, in order; a
 * word without id is new). 422 VALIDATION_ERROR with a Spanish message when a rule fails.
 */
export const updatePageVocabulary = (
  id: string,
  words: Array<Omit<VocabularyWord, "id"> & { id?: string }>,
) =>
  apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}/vocabulary`, {
    method: "PUT",
    body: JSON.stringify({ words }),
  });

/**
 * Spec 085: sets the page's DRAFT presentation. 422 VALIDATION_ERROR when SLIDE is asked for a page of
 * a theory lesson.
 */
export const setPagePresentation = (
  id: string,
  presentation: PagePresentation,
) =>
  apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}/presentation`, {
    method: "PUT",
    body: JSON.stringify({ presentation }),
  });
