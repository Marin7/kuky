import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { isCourseAvailable, type Course } from "@/lib/courses";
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
      {courses.map((course) =>
        isCourseAvailable(course.id) ? (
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
        ) : (
          <span
            key={course.id}
            aria-disabled="true"
            title={`${course.name} — ${t("courses.comingSoon")}`}
            className="cursor-not-allowed rounded-md p-1"
          >
            <CourseIcon
              course={course}
              className="h-8 w-8 opacity-40 grayscale"
            />
          </span>
        ),
      )}
    </nav>
  );
}
