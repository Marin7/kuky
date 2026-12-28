// Courses are a fixed set of levels (A1, A2, B1, B2). Names/order come from the public API;
// their icons are built into the site, keyed by course id.
import { API_ORIGIN } from "@/lib/api";
import type { Unit } from "@/lib/units";
import a1Icon from "@/assets/courses/a1.svg";
import a2Icon from "@/assets/courses/a2.svg";
import b1Icon from "@/assets/courses/b1.svg";
import b2Icon from "@/assets/courses/b2.svg";

const API_BASE = `${API_ORIGIN}/api/v1`;

export interface ApiError {
  error: string;
  message: string;
}

export interface Course {
  id: string;
  name: string;
}

export interface CourseDetail extends Course {
  units: Unit[];
}

const COURSE_ICONS: Record<string, string> = {
  a1: a1Icon,
  a2: a2Icon,
  b1: b1Icon,
  b2: b2Icon,
};

export const courseIcon = (courseId: string): string | undefined =>
  COURSE_ICONS[courseId];

/** Courses whose content is ready. The others are shown greyed out, without a link. */
const AVAILABLE_COURSES = new Set(["a1"]);

export const isCourseAvailable = (courseId: string): boolean =>
  AVAILABLE_COURSES.has(courseId);

async function apiCall<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) {
    throw data as ApiError;
  }
  return data as T;
}

export const getCourses = () => apiCall<Course[]>("/courses");
export const getCourse = (id: string) =>
  apiCall<CourseDetail>(`/courses/${id}`);
