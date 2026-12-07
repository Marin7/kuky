// Shared audio library for lesson pages (spec 081). Bytes live in the database; the public URL carries
// the clip's version, which changes whenever its recording is replaced (browsers can cache forever and
// still never play a stale clip). Admin calls are teacher-only (/api/v1/admin/**).
import { API_ORIGIN } from "@/lib/api";
import type { ApiError } from "@/lib/lessons";

const API_BASE = `${API_ORIGIN}/api/v1`;

export const LESSON_AUDIO_MAX_BYTES = 10 * 1024 * 1024;
export const LESSON_AUDIO_ACCEPT =
  "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,audio/x-wav,.mp3,.m4a,.aac,.ogg,.oga,.wav";

export interface LessonAudio {
  id: string;
  name: string;
  fileName: string;
  contentType: string;
  byteSize: number;
  durationMs: number | null;
  version: number;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LessonAudioPage {
  items: LessonAudio[];
  page: number;
  pageSize: number;
  total: number;
}

/** Public URL of a clip's bytes. `version` busts caches when the recording is replaced. */
export function lessonAudioUrl(id: string, version: number): string {
  return `${API_BASE}/lesson-audio/${id}/content?v=${version}`;
}

/** The clip a BUTTON or FLIP_CARD content carries, as something playable; null when it has none. */
export function audioOf(
  content:
    | { audioId?: string | null; audioVersion?: number }
    | null
    | undefined,
): { id: string; url: string } | null {
  const id = content?.audioId;
  if (typeof id !== "string" || id === "") return null;
  return { id, url: lessonAudioUrl(id, content?.audioVersion ?? 1) };
}

/** Client-side pre-check mirroring the server rules; returns an i18n key or null when fine. */
export function lessonAudioFileProblem(
  file: File,
): "tooLarge" | "badType" | null {
  if (file.size > LESSON_AUDIO_MAX_BYTES) return "tooLarge";
  // The server checks the real bytes; this only catches obvious non-audio picks.
  if (file.type && !file.type.startsWith("audio/")) return "badType";
  return null;
}

/**
 * The clip's length as the browser reads it, in ms; null when it cannot tell (the server then shows
 * no duration). Display only: never trusted for anything else.
 */
export function measureDurationMs(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    let done = false;
    const finish = (value: number | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 5000);
    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", () =>
      finish(
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.round(audio.duration * 1000)
          : null,
      ),
    );
    audio.addEventListener("error", () => finish(null));
    audio.src = url;
  });
}

/** "m:ss" (or "h:mm:ss"); "—" when unknown. */
export function formatDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return "—";
  const total = Math.max(1, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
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

function fileForm(file: File, durationMs: number | null): FormData {
  const form = new FormData();
  form.append("file", file);
  if (durationMs != null) form.append("durationMs", String(durationMs));
  return form;
}

export const listLessonAudio = (page: number) =>
  call<LessonAudioPage>(`/admin/lesson-audio?page=${page}`);

// No Content-Type header: the browser sets the multipart boundary itself.
export const uploadLessonAudio = (file: File, durationMs: number | null) =>
  call<LessonAudio>("/admin/lesson-audio", {
    method: "POST",
    body: fileForm(file, durationMs),
  });

export const replaceLessonAudioFile = (
  id: string,
  file: File,
  durationMs: number | null,
) =>
  call<LessonAudio>(`/admin/lesson-audio/${id}/file`, {
    method: "PUT",
    body: fileForm(file, durationMs),
  });

export const renameLessonAudio = (id: string, name: string) =>
  call<LessonAudio>(`/admin/lesson-audio/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

export const deleteLessonAudio = (id: string) =>
  call<void>(`/admin/lesson-audio/${id}`, { method: "DELETE" });
