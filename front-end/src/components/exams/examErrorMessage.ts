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

/**
 * Message for an exam API error, in the language of `t`. Validation errors show the server's
 * own (Spanish) message in the admin tab; the Romanian student pages pass
 * `serverMessage: false` to get the generic `exams.errors.VALIDATION_ERROR` instead.
 */
export function examErrorMessage(
  t: TFunction,
  error: unknown,
  { serverMessage = true }: { serverMessage?: boolean } = {},
): string {
  if (isApiError(error)) {
    if ((KNOWN_CODES as readonly string[]).includes(error.error)) {
      return t(`exams.errors.${error.error as KnownCode}`);
    }
    if (error.error === "VALIDATION_ERROR") {
      return serverMessage && error.message
        ? error.message
        : t("exams.errors.VALIDATION_ERROR");
    }
  }
  return t("exams.errors.generic");
}

export function examErrorCode(error: unknown): string | null {
  return isApiError(error) ? error.error : null;
}
