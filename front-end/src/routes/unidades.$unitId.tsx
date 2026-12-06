import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { seo } from "@/lib/seo";
import { LessonKindBadge } from "@/components/lessons/LessonKindBadge";
import { getUnitLessons, type ApiError, type UnitLessons } from "@/lib/lessons";
import { getUnitProgress, type UnitProgress } from "@/lib/progress";
import { useSignedIn } from "@/lib/useSignedIn";
import { ProgressBar } from "@/components/progress/ProgressBar";

export const Route = createFileRoute("/unidades/$unitId")({
  head: () => ({
    meta: seo({
      title: "Unidad — Destino: Español",
      description: "Lecciones de la unidad del curso de español.",
    }),
  }),
  component: UnidadPage,
});

function UnidadPage() {
  const { t } = useTranslation();
  const { unitId } = Route.useParams();
  const [data, setData] = useState<UnitLessons | null>(null);
  const [state, setState] = useState<
    "loading" | "ready" | "notFound" | "error"
  >("loading");

  useEffect(() => {
    setState("loading");
    getUnitLessons(unitId)
      .then((d) => {
        setData(d);
        setState("ready");
      })
      .catch((e: ApiError) =>
        setState(e?.error === "UNIT_NOT_FOUND" ? "notFound" : "error"),
      );
  }, [unitId]);

  // Spec 078: signed-in learners see each lesson's progress; signed-out visitors see no change.
  const signedIn = useSignedIn();
  const [progress, setProgress] = useState<UnitProgress | null>(null);
  useEffect(() => {
    setProgress(null);
    if (signedIn !== "signedIn") return;
    let alive = true;
    getUnitProgress(unitId)
      .then((p) => {
        if (alive) setProgress(p);
      })
      .catch(() => {
        // No progress shown; the unit page itself still works.
      });
    return () => {
      alive = false;
    };
  }, [unitId, signedIn]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      {state === "ready" && data ? (
        <Link
          to="/cursos/$courseId"
          params={{ courseId: data.unit.courseId }}
          className="text-sm font-medium text-primary hover:underline"
        >
          ← {t("unit.back")} {data.unit.courseName}
        </Link>
      ) : (
        <Link
          to="/cursos"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← {t("courses.back")}
        </Link>
      )}

      {state === "loading" && (
        <p className="mt-8 animate-pulse text-sm text-muted-foreground">
          {t("common.loading")}
        </p>
      )}
      {state === "notFound" && (
        <p className="mt-8 text-muted-foreground">{t("unit.notFound")}</p>
      )}
      {state === "error" && (
        <p className="mt-8 text-sm text-destructive">{t("unit.loadError")}</p>
      )}
      {state === "ready" && data && (
        <>
          <h1 className="mt-8 font-display text-4xl font-semibold break-words md:text-5xl">
            {data.unit.title}
          </h1>
          <p className="mt-3 text-muted-foreground break-words">
            {data.unit.description}
          </p>
          <h2 className="mt-12 font-display text-2xl font-semibold">
            {t("unit.lessonsTitle")}
          </h2>
          {data.lessons.length === 0 && (
            <p className="mt-3 text-muted-foreground">
              {t("unit.lessonsEmpty")}
            </p>
          )}
          {data.lessons.length > 0 && (
            <ol className="mt-4 grid gap-4 sm:grid-cols-2">
              {data.lessons.map((lesson, index) => (
                <li key={lesson.id}>
                  <Link
                    to="/lecciones/$lessonId"
                    params={{ lessonId: lesson.id }}
                    className="flex h-full flex-col gap-2 rounded-lg border bg-card p-4 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="font-display text-lg font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="flex flex-wrap items-center gap-2 font-semibold break-words">
                        {lesson.title}
                        <LessonKindBadge kind={lesson.kind} />
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground break-words">
                        {lesson.description}
                      </p>
                    </div>
                    <LessonCardProgress
                      progress={progress?.lessons.find(
                        (l) => l.lessonId === lesson.id,
                      )}
                    />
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

/** A lesson card's progress line: bar + count, or "no content yet"; nothing when signed out. */
function LessonCardProgress({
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
