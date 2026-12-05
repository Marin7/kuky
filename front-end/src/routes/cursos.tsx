import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { seo } from "@/lib/seo";
import { getCourses, type Course } from "@/lib/courses";
import { CoursesGrid } from "@/components/courses/CoursesGrid";

export const Route = createFileRoute("/cursos")({
  head: () => ({
    meta: seo({
      title: "Cursos — Destino: Español",
      description:
        "Cursos de español por niveles (A1, A2, B1, B2) para estudiantes rumanos.",
      path: "/cursos",
    }),
  }),
  component: CursosPage,
});

function CursosPage() {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch(() => {
        setFailed(true);
        setCourses([]);
      });
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="font-display text-4xl font-semibold md:text-5xl">
        {t("courses.title")}
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">{t("courses.intro")}</p>
      <div className="mt-10">
        {courses === null ? (
          <p className="animate-pulse text-sm text-muted-foreground">
            {t("common.loading")}
          </p>
        ) : failed ? (
          <p className="text-sm text-destructive">{t("courses.loadError")}</p>
        ) : courses.length === 0 ? (
          <p className="text-muted-foreground">{t("courses.empty")}</p>
        ) : (
          <CoursesGrid courses={courses} />
        )}
      </div>
    </div>
  );
}
