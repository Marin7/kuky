// University exam registration zone (specs/058-exam-registration).
// Public endpoints need no account; admin endpoints use the admin's auth cookie.
// Dates/times are Romanian wall-clock strings from the server — never convert them in the browser.
import { API_ORIGIN } from "@/lib/api";

const API_BASE = `${API_ORIGIN}/api/v1`;

export interface ApiError {
  error: string;
  message: string;
}

async function apiCall<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({
    error: "UNKNOWN",
    message: "",
  }));
  if (!res.ok) throw data as ApiError;
  return data as T;
}

export function isApiError(e: unknown): e is ApiError {
  return typeof e === "object" && e !== null && "error" in e;
}

// ---- Types ---------------------------------------------------------------

export type RegistrationSource = "PUBLIC" | "ADMIN";

/** `date` = YYYY-MM-DD, `time` = HH:mm, both Romanian local time. */
export interface ExamSlotSummary {
  id: string;
  date: string;
  time: string;
  classroom: string;
}

export interface PublicExamSlot extends ExamSlotSummary {
  startsAt: string;
  capacity: number;
  seatsLeft: number;
}

export interface RegistrantInput {
  firstName: string;
  lastName: string;
  email: string;
}

export interface RegistrationConfirmation {
  slot: ExamSlotSummary;
  firstName: string;
  lastName: string;
}

export interface OwnRegistration {
  firstName: string;
  lastName: string;
  slot: ExamSlotSummary;
  active: boolean;
}

export interface AdminExamSlot extends ExamSlotSummary {
  startsAt: string;
  capacity: number;
  seatsTaken: number;
  upcoming: boolean;
  purgeOn: string | null;
}

export interface ExamSlotInput {
  date: string;
  time: string;
  classroom: string;
  capacity: number;
}

export interface AdminExamRegistration {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  registeredAt: string;
  source: RegistrationSource;
}

// ---- Public (no account) -------------------------------------------------

export const getExamSlots = () => apiCall<PublicExamSlot[]>("/exams/slots");

export const registerForExam = (slotId: string, input: RegistrantInput) =>
  apiCall<RegistrationConfirmation>("/exams/registrations", {
    method: "POST",
    body: JSON.stringify({ slotId, ...input }),
  });

const tokenPath = (token: string) =>
  `/exams/registrations/${encodeURIComponent(token)}`;

export const getOwnRegistration = (token: string) =>
  apiCall<OwnRegistration>(tokenPath(token));

export const cancelOwnRegistration = (token: string) =>
  apiCall<void>(tokenPath(token), { method: "DELETE" });

export const moveOwnRegistration = (token: string, slotId: string) =>
  apiCall<OwnRegistration>(`${tokenPath(token)}/move`, {
    method: "POST",
    body: JSON.stringify({ slotId }),
  });

// ---- Admin ----------------------------------------------------------------

export const getAdminExamSlots = () =>
  apiCall<AdminExamSlot[]>("/admin/exams/slots");

export const createExamSlot = (input: ExamSlotInput) =>
  apiCall<AdminExamSlot>("/admin/exams/slots", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateExamSlot = (id: string, input: ExamSlotInput) =>
  apiCall<AdminExamSlot>(`/admin/exams/slots/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

export const deleteExamSlot = (id: string) =>
  apiCall<void>(`/admin/exams/slots/${id}`, { method: "DELETE" });

export const getSlotRegistrations = (slotId: string) =>
  apiCall<AdminExamRegistration[]>(
    `/admin/exams/slots/${slotId}/registrations`,
  );

export const addRegistration = (slotId: string, input: RegistrantInput) =>
  apiCall<AdminExamRegistration>(`/admin/exams/slots/${slotId}/registrations`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const removeRegistration = (registrationId: string) =>
  apiCall<void>(`/admin/exams/registrations/${registrationId}`, {
    method: "DELETE",
  });

/** Downloads the slot's CSV. Call from a click handler (browser-only). */
export async function downloadRegistrationsCsv(slot: AdminExamSlot) {
  const res = await fetch(
    `${API_BASE}/admin/exams/slots/${slot.id}/registrations.csv`,
    { credentials: "include" },
  );
  if (!res.ok) throw new Error(`CSV download failed: ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `examen-${slot.date}-${slot.time.replace(":", "")}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---- Display helpers (no time-zone conversion) ---------------------------

/** "Lunes, 20 de enero de 2027" from a YYYY-MM-DD string, rendered identically on server and client. */
export function formatExamDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const text = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("es-ES", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "20/01/2027 10:15" in Romanian time, for registration timestamps (absolute instants). */
export function formatRegisteredAt(instant: string): string {
  return new Date(instant).toLocaleString("es-ES", {
    timeZone: "Europe/Bucharest",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
