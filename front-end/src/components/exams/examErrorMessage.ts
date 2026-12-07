import type { TFunction } from "i18next";
import { isApiError } from "@/lib/exams";

const KNOWN_CODES = [
  "EXAM_SLOT_FULL",
  "EXAM_SLOT_CLOSED",
  "EXAM_SLOT_NOT_FOUND",
  "EXAM_EMAIL_ALREADY_REGISTERED",
  "EXAM_REGISTRATION_NOT_FOUND",
  "EXAM_CAPACITY_BELOW_REGISTRATIONS",
  "RATE_LIMIT_EXCEEDED",
] as const;

type KnownCode = (typeof KNOWN_CODES)[number];

/** Spanish message for an exam API error; validation errors show the server's own message. */
export function examErrorMessage(t: TFunction, error: unknown): string {
  if (isApiError(error)) {
    if ((KNOWN_CODES as readonly string[]).includes(error.error)) {
      return t(`exams.errors.${error.error as KnownCode}`);
    }
    if (error.error === "VALIDATION_ERROR" && error.message) {
      return error.message;
    }
  }
  return t("exams.errors.generic");
}

export function examErrorCode(error: unknown): string | null {
  return isApiError(error) ? error.error : null;
}
