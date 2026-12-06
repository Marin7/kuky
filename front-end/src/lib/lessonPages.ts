// Lesson pages: an ordered list (0..50) of pages, each with a title and a short description,
// inside every lesson. The public view comes from one endpoint that returns the lesson plus all
// its pages; the admin calls are teacher-only (/api/v1/admin/**), cookie-authenticated.
import { API_ORIGIN } from "@/lib/api";
import type { ApiError, LessonKind } from "@/lib/lessons";
import type { PageBlock } from "@/lib/pageBlocks";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const LESSON_PAGE_TITLE_MAX = 100;
export const LESSON_PAGE_DESCRIPTION_MAX = 300;
export const LESSON_PAGE_MAX = 50;

/** Public view of a page (title, optional description, and its content blocks in order). */
export interface LessonPage {
  id: string;
  title: string;
  description: string;
  blocks: PageBlock[];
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
