// Course progress of the signed-in account (spec 078). Every call is own-account only: the
// server takes the account from the auth cookie, so there is never a user id here.
import { API_ORIGIN } from "@/lib/api";

const API_BASE = `${API_ORIGIN}/api/v1/me/progress`;

/** An API failure; `status` lets callers tell an expired session (401) from other errors. */
export class ProgressError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(code ?? `HTTP ${status}`);
  }
}

export interface PageCompletion {
  pageId: string;
  completedAt: string;
}

export interface ProgressCount {
  completedPages: number;
  totalPages: number;
}

export interface CourseProgress extends ProgressCount {
  courseId: string;
  units: (ProgressCount & { unitId: string })[];
}

export interface UnitProgress extends ProgressCount {
  unitId: string;
  lessons: (ProgressCount & { lessonId: string })[];
}

export interface LessonProgress {
  lessonId: string;
  completedPageIds: string[];
}

async function call<T>(endpoint: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, {
      credentials: "include",
      ...init,
    });
  } catch {
    throw new ProgressError(0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ProgressError(res.status, data?.error);
  return data as T;
}

/** Records the page as completed (idempotent: repeating it changes nothing). */
export const markPageCompleted = (pageId: string) =>
  call<PageCompletion>(`/pages/${pageId}`, { method: "PUT" });

export const getCourseProgress = (courseId: string) =>
  call<CourseProgress>(`/courses/${courseId}`);

export const getUnitProgress = (unitId: string) =>
  call<UnitProgress>(`/units/${unitId}`);

export const getLessonProgress = (lessonId: string) =>
  call<LessonProgress>(`/lessons/${lessonId}`);

/** One published page in the course outline, marked once this account completed it. */
export interface OutlinePage {
  pageId: string;
  title: string;
  completed: boolean;
}

export interface OutlineLesson extends ProgressCount {
  lessonId: string;
  title: string;
  kind: "REGULAR" | "THEORY";
  pages: OutlinePage[];
}

export interface OutlineUnit extends ProgressCount {
  unitId: string;
  title: string;
  lessons: OutlineLesson[];
}

/**
 * The whole course in reading order (units → lessons → published pages) with this account's
 * completed pages. Units and lessons without published pages are left out.
 */
export interface CourseOutline extends ProgressCount {
  courseId: string;
  courseName: string;
  units: OutlineUnit[];
}

export const getCourseOutline = (courseId: string) =>
  call<CourseOutline>(`/courses/${courseId}/outline`);

// ---- Spec 096: guest progress ---------------------------------------------------------------

/**
 * Adds pages completed in this browser before signing in to the account. Idempotent and
 * insert-only; the server skips unknown and unpublished ids. At most `MAX_BULK_PAGE_IDS` ids.
 */
export const markPagesCompleted = (pageIds: string[], signal?: AbortSignal) =>
  call<{ recorded: number }>("/pages", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pageIds }),
    signal,
  });

/** Mirrors `BulkCompletionRequest.MAX_PAGE_IDS` on the server — keep identical. */
export const MAX_BULK_PAGE_IDS = 1000;

/** One published page of the public course outline (no completion data). */
export interface PublicOutlinePage {
  pageId: string;
  title: string;
}

export interface PublicLessonOutline {
  lessonId: string;
  title: string;
  kind: "REGULAR" | "THEORY";
  pages: PublicOutlinePage[];
}

export interface PublicUnitOutline {
  unitId: string;
  title: string;
  lessons: PublicLessonOutline[];
}

/**
 * The course's published structure, the same for everyone: units → lessons → published pages in
 * reading order; units and lessons without published pages are left out.
 */
export interface PublicCourseOutline {
  courseId: string;
  courseName: string;
  units: PublicUnitOutline[];
}

/** Public (no account needed): read with the course, not under /me. */
export async function getPublicCourseOutline(
  courseId: string,
): Promise<PublicCourseOutline> {
  let res: Response;
  try {
    res = await fetch(
      `${API_ORIGIN}/api/v1/courses/${encodeURIComponent(courseId)}/outline`,
      { credentials: "include" },
    );
  } catch {
    throw new ProgressError(0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ProgressError(res.status, data?.error);
  return data as PublicCourseOutline;
}
