import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { getCourses, type Course } from "@/lib/courses";
import { CoursesGrid } from "@/components/courses/CoursesGrid";

/** Landing-page section. Renders nothing when there are no courses (or on error). */
export function CoursesSection() {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch(() => setCourses([]));
  }, []);

  if (courses.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <h2 className="text-center font-display text-3xl font-semibold md:text-4xl">
        {t("courses.sectionTitle")}
      </h2>
      <div className="mt-10">
        <CoursesGrid courses={courses} />
      </div>
      <p className="mt-6 text-center">
        <Link
          to="/cursos"
          className="text-sm font-medium text-primary hover:underline"
        >
          {t("courses.back")}
        </Link>
      </p>
    </section>
  );
}
