import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { seo } from "@/lib/seo";
import { getCourse, type ApiError, type CourseDetail } from "@/lib/courses";
import { getCourseProgress, type CourseProgress } from "@/lib/progress";
import { useSignedIn } from "@/lib/useSignedIn";
import { CourseIcon } from "@/components/courses/CourseIcon";
import { ProgressBar } from "@/components/progress/ProgressBar";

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

  // Spec 078: signed-in learners see their progress; signed-out visitors see the page as before.
  const signedIn = useSignedIn();
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  useEffect(() => {
    setProgress(null);
    if (signedIn !== "signedIn") return;
    let alive = true;
    getCourseProgress(courseId)
      .then((p) => {
        if (alive) setProgress(p);
      })
      .catch(() => {
        // No progress shown; the course page itself still works.
      });
    return () => {
      alive = false;
    };
  }, [courseId, signedIn]);
  const unitProgress = (unitId: string) =>
    progress?.units.find((u) => u.unitId === unitId);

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
          {progress && progress.totalPages > 0 && (
            <section
              aria-label={t("progress.courseTitle")}
              className="mt-8 rounded-lg border bg-card p-4"
            >
              <h2 className="mb-3 text-sm font-semibold">
                {t("progress.courseTitle")}
              </h2>
              <ProgressBar
                completed={progress.completedPages}
                total={progress.totalPages}
              />
            </section>
          )}
          <h2 className="mt-12 font-display text-2xl font-semibold">
            {t("courses.unitsTitle")}
          </h2>
          {course.units.length === 0 && (
            <p className="mt-3 text-muted-foreground">
              {t("courses.unitsEmpty")}
            </p>
          )}
          {course.units.length > 0 && (
            <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {course.units.map((unit, index) => (
                <li key={unit.id}>
                  <Link
                    to="/unidades/$unitId"
                    params={{ unitId: unit.id }}
                    className="flex h-full flex-col gap-2 rounded-lg border bg-card p-4 transition-colors hover:border-primary"
                  >
                    <span className="font-display text-lg font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold break-words">
                        {unit.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground break-words">
                        {unit.description}
                      </p>
                    </div>
                    <UnitCardProgress progress={unitProgress(unit.id)} />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}

/** A unit card's progress line: bar + count, or "no content yet"; nothing when signed out. */
function UnitCardProgress({
  progress,
}: {
  progress?: { completedPages: number; totalPages: number };
}) {
  if (!progress) return null;
  return (
    <ProgressBar
      className="mt-auto pt-2"
      size="sm"
      showNoContent
      completed={progress.completedPages}
      total={progress.totalPages}
    />
  );
}
