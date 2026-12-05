// Shared image library for lesson pages. Bytes live in the database; the public <img> URL carries
// the image's version, which changes whenever its file is replaced (browsers can cache forever
// and still never show a stale picture). Admin calls are teacher-only (/api/v1/admin/**).
import { API_ORIGIN } from "@/lib/api";
import type { ApiError } from "@/lib/lessons";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const LESSON_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const LESSON_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const ALLOWED_TYPES = LESSON_IMAGE_ACCEPT.split(",");

export interface LessonImage {
  id: string;
  fileName: string;
  contentType: string;
  byteSize: number;
  version: number;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LessonImagePage {
  items: LessonImage[];
  page: number;
  pageSize: number;
  total: number;
}

/** Public URL of an image's bytes. `version` busts caches when the file is replaced. */
export function lessonImageUrl(id: string, version: number): string {
  return `${API_BASE}/lesson-images/${id}/content?v=${version}`;
}

/** Client-side pre-check mirroring the server rules; returns an i18n key or null when fine. */
export function lessonImageFileProblem(
  file: File,
): "tooLarge" | "badType" | null {
  if (file.size > LESSON_IMAGE_MAX_BYTES) return "tooLarge";
  if (file.type && !ALLOWED_TYPES.includes(file.type)) return "badType";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function call<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    ...options,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) {
    throw data as ApiError;
  }
  return data as T;
}

function fileForm(file: File): FormData {
  const form = new FormData();
  form.append("file", file);
  return form;
}

export const listLessonImages = (page: number) =>
  call<LessonImagePage>(`/admin/lesson-images?page=${page}`);

// No Content-Type header: the browser sets the multipart boundary itself.
export const uploadLessonImage = (file: File) =>
  call<LessonImage>("/admin/lesson-images", {
    method: "POST",
    body: fileForm(file),
  });

export const replaceLessonImageFile = (id: string, file: File) =>
  call<LessonImage>(`/admin/lesson-images/${id}/file`, {
    method: "PUT",
    body: fileForm(file),
  });

export const deleteLessonImage = (id: string) =>
  call<void>(`/admin/lesson-images/${id}`, { method: "DELETE" });
