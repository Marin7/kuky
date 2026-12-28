import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { isCourseAvailable, type Course } from "@/lib/courses";
import { CourseIcon } from "@/components/courses/CourseIcon";

export function CoursesGrid({ courses }: { courses: Course[] }) {
  const { t } = useTranslation();
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
      {courses.map((course) => (
        <li key={course.id}>
          {isCourseAvailable(course.id) ? (
            <Link
              to="/cursos/$courseId"
              params={{ courseId: course.id }}
              className="flex h-full flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center transition-colors hover:bg-accent/20"
            >
              <CourseIcon course={course} className="h-16 w-16" />
              <span className="font-display text-xl font-semibold">
                {course.name}
              </span>
            </Link>
          ) : (
            <div
              aria-disabled="true"
              className="flex h-full cursor-not-allowed flex-col items-center gap-3 rounded-xl border border-border bg-muted p-6 text-center text-muted-foreground"
            >
              <CourseIcon
                course={course}
                className="h-16 w-16 opacity-40 grayscale"
              />
              <span className="font-display text-xl font-semibold">
                {course.name}
              </span>
              <span className="text-xs">{t("courses.comingSoon")}</span>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
