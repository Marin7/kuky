// Units: ordered blocks inside each (fixed) course. The public shape comes embedded in the
// course detail (see lib/courses.ts); the admin calls below are teacher-only
// (/api/v1/admin/**), cookie-authenticated like lib/admin.ts.
import { API_ORIGIN } from "@/lib/api";

const API_BASE = `${API_ORIGIN}/api/v1`;

export interface ApiError {
  error: string;
  message: string;
}

/** Public view of a unit (title + short description). */
export interface Unit {
  id: string;
  title: string;
  description: string;
}

export interface AdminUnit extends Unit {
  courseId: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export const UNIT_TITLE_MAX = 100;
export const UNIT_DESCRIPTION_MAX = 300;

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

export interface UnitInput {
  title: string;
  description: string;
}

export const getAdminUnits = (courseId: string) =>
  apiCall<AdminUnit[]>(`/admin/courses/${courseId}/units`);

export const createUnit = (courseId: string, input: UnitInput) =>
  apiCall<AdminUnit>(`/admin/courses/${courseId}/units`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateUnit = (id: string, input: UnitInput) =>
  apiCall<AdminUnit>(`/admin/units/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

export const reorderUnits = (courseId: string, orderedIds: string[]) =>
  apiCall<AdminUnit[]>(`/admin/courses/${courseId}/units/order`, {
    method: "PUT",
    body: JSON.stringify({ orderedIds }),
  });

export const moveUnit = (id: string, courseId: string) =>
  apiCall<AdminUnit>(`/admin/units/${id}/course`, {
    method: "PUT",
    body: JSON.stringify({ courseId }),
  });

export const deleteUnit = (id: string) =>
  apiCall<void>(`/admin/units/${id}`, { method: "DELETE" });
