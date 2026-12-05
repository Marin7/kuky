import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { Course } from "@/lib/courses";
import { CourseIcon } from "@/components/courses/CourseIcon";

/** Course icons shown next to the main logo (desktop). Renders nothing without courses. */
export function CourseHeaderStrip({ courses }: { courses: Course[] }) {
  const { t } = useTranslation();
  if (courses.length === 0) return null;
  return (
    <nav
      aria-label={t("courses.stripLabel")}
      className="hidden items-center gap-1 border-l border-border/60 pl-3 lg:flex"
    >
      {courses.map((course) => (
        <Link
          key={course.id}
          to="/cursos/$courseId"
          params={{ courseId: course.id }}
          title={course.name}
          aria-label={course.name}
          className="rounded-md p-1 transition-colors hover:bg-accent/30"
        >
          <CourseIcon course={course} className="h-8 w-8" />
        </Link>
      ))}
    </nav>
  );
}
