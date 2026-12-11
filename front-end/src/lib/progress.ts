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
