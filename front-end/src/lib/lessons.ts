// Lessons: ordered teaching sessions inside each unit. The public shape comes from the unit
// page endpoint; the admin calls below are teacher-only (/api/v1/admin/**), cookie-authenticated
// like lib/units.ts.
import { API_ORIGIN } from "@/lib/api";

const API_BASE = `${API_ORIGIN}/api/v1`;

export interface ApiError {
  error: string;
  message: string;
}

/** Public view of a lesson (title + description). */
export type LessonKind = "REGULAR" | "THEORY";

export interface Lesson {
  id: string;
  title: string;
  description: string;
  kind: LessonKind;
}

export interface AdminLesson extends Lesson {
  unitId: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface UnitLessons {
  unit: {
    id: string;
    title: string;
    description: string;
    courseId: string;
    courseName: string;
  };
  lessons: Lesson[];
}

export const LESSON_TITLE_MAX = 100;
export const LESSON_DESCRIPTION_MAX = 300;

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

export interface LessonInput {
  title: string;
  description: string;
}

/** Creation also picks the kind; it can never be changed afterwards. */
export interface CreateLessonInput extends LessonInput {
  kind?: LessonKind;
}

export const getUnitLessons = (unitId: string) =>
  apiCall<UnitLessons>(`/units/${unitId}/lessons`);

export const getAdminLessons = () => apiCall<AdminLesson[]>("/admin/lessons");

export const createLesson = (unitId: string, input: CreateLessonInput) =>
  apiCall<AdminLesson>(`/admin/units/${unitId}/lessons`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateLesson = (id: string, input: LessonInput) =>
  apiCall<AdminLesson>(`/admin/lessons/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

export const reorderLessons = (unitId: string, orderedIds: string[]) =>
  apiCall<AdminLesson[]>(`/admin/units/${unitId}/lessons/order`, {
    method: "PUT",
    body: JSON.stringify({ orderedIds }),
  });

export const moveLesson = (id: string, unitId: string) =>
  apiCall<AdminLesson>(`/admin/lessons/${id}/unit`, {
    method: "PUT",
    body: JSON.stringify({ unitId }),
  });

export const deleteLesson = (id: string) =>
  apiCall<void>(`/admin/lessons/${id}`, { method: "DELETE" });
