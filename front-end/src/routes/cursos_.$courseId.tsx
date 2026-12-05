import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { seo } from "@/lib/seo";
import { getCourse, type ApiError, type CourseDetail } from "@/lib/courses";
import { CourseIcon } from "@/components/courses/CourseIcon";

export const Route = createFileRoute("/cursos_/$courseId")({
  head: () => ({
    meta: seo({
      title: "Curso — Destino: Español",
      description: "Curso de español por niveles para estudiantes rumanos.",
    }),
  }),
  component: CursoPage,
});

function CursoPage() {
  const { t } = useTranslation();
  const { courseId } = Route.useParams();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [state, setState] = useState<
    "loading" | "ready" | "notFound" | "error"
  >("loading");

  useEffect(() => {
    setState("loading");
    getCourse(courseId)
      .then((c) => {
        setCourse(c);
        setState("ready");
      })
      .catch((e: ApiError) =>
        setState(e?.error === "COURSE_NOT_FOUND" ? "notFound" : "error"),
      );
  }, [courseId]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link
        to="/cursos"
        className="text-sm font-medium text-primary hover:underline"
      >
        ← {t("courses.back")}
      </Link>

      {state === "loading" && (
        <p className="mt-8 animate-pulse text-sm text-muted-foreground">
          {t("common.loading")}
        </p>
      )}
      {state === "notFound" && (
        <p className="mt-8 text-muted-foreground">{t("courses.notFound")}</p>
      )}
      {state === "error" && (
        <p className="mt-8 text-sm text-destructive">
          {t("courses.loadError")}
        </p>
      )}
      {state === "ready" && course && (
        <>
          <div className="mt-8 flex items-center gap-5">
            <CourseIcon course={course} className="h-20 w-20" />
            <h1 className="font-display text-4xl font-semibold md:text-5xl">
              {course.name}
            </h1>
          </div>
          <h2 className="mt-12 font-display text-2xl font-semibold">
            {t("courses.unitsTitle")}
          </h2>
          {course.units.length === 0 && (
            <p className="mt-3 text-muted-foreground">
              {t("courses.unitsEmpty")}
            </p>
          )}
        </>
      )}
    </div>
  );
}
