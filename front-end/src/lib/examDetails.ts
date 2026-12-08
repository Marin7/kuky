import type { ExamLevel, ExamType, StudyYear } from "@/lib/exams";

// Shared rules for the five registration details (the students' form and the
// teacher's "add student" dialog both use ExamDetailsFields with these).

export const MAX_DETAIL = 150;

/** The five registration details while being filled in ("" = not chosen yet). */
export interface ExamDetailsValue {
  faculty: string;
  specialization: string;
  studyYear: StudyYear | "";
  examType: ExamType | "";
  level: ExamLevel | "";
}

export const EMPTY_DETAILS: ExamDetailsValue = {
  faculty: "",
  specialization: "",
  studyYear: "",
  examType: "",
  level: "",
};

export interface CompleteExamDetails {
  faculty: string;
  specialization: string;
  studyYear: StudyYear;
  examType: ExamType;
  level: ExamLevel;
}

/** Trimmed details ready to send, or why they can't be sent yet. */
export function checkExamDetails(
  v: ExamDetailsValue,
):
  | { ok: true; details: CompleteExamDetails }
  | { ok: false; reason: "required" | "tooLong" } {
  const faculty = v.faculty.trim();
  const specialization = v.specialization.trim();
  if (!faculty || !specialization || !v.studyYear || !v.examType || !v.level) {
    return { ok: false, reason: "required" };
  }
  if (faculty.length > MAX_DETAIL || specialization.length > MAX_DETAIL) {
    return { ok: false, reason: "tooLong" };
  }
  return {
    ok: true,
    details: {
      faculty,
      specialization,
      studyYear: v.studyYear,
      examType: v.examType,
      level: v.level,
    },
  };
}
