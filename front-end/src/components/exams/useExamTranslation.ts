import { useTranslation } from "react-i18next";

/** Locale of the student exam pages and their dates. */
export const EXAM_DATE_LOCALE = "ro-RO";

/**
 * The student exam pages (/examenes and the personal link) are for Paula's Romanian
 * university students, so they are always in Romanian, whatever the site language.
 * Strings live under `exams` in ro.ts; Paula's admin tab keeps the normal `useTranslation`.
 */
export function useExamTranslation() {
  return useTranslation("translation", { lng: "ro" });
}
