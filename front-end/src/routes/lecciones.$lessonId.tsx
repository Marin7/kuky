import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { seo } from "@/lib/seo";
import type { ApiError } from "@/lib/lessons";
import { getLessonView, type LessonView } from "@/lib/lessonPages";
import { Button } from "@/components/ui/button";
import { LessonKindBadge } from "@/components/lessons/LessonKindBadge";
import { BlockRenderer } from "@/components/lessons/BlockRenderer";

export const Route = createFileRoute("/lecciones/$lessonId")({
  validateSearch: (search: Record<string, unknown>): { pagina?: number } => {
    const n = Number(search.pagina);
    return Number.isInteger(n) ? { pagina: n } : {};
  },
  head: () => ({
    meta: seo({
      title: "Lección — Destino: Español",
      description: "Páginas de la lección del curso de español.",
    }),
  }),
  component: LeccionPage,
});

function LeccionPage() {
  const { t } = useTranslation();
  const { lessonId } = Route.useParams();
  const { pagina } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [data, setData] = useState<LessonView | null>(null);
  const [state, setState] = useState<
    "loading" | "ready" | "notFound" | "error"
  >("loading");

  useEffect(() => {
    setState("loading");
    getLessonView(lessonId)
      .then((d) => {
        setData(d);
        setState("ready");
      })
      .catch((e: ApiError) =>
        setState(e?.error === "LESSON_NOT_FOUND" ? "notFound" : "error"),
      );
  }, [lessonId]);

  // A theory lesson is one long page: no page numbers, navigation or page title.
  const isTheory = data?.lesson.kind === "THEORY";
  const total = data?.pages.length ?? 0;
  // Out-of-range or missing page numbers fall back to the nearest valid page.
  // The search value may arrive unvalidated (e.g. "abc"), so only trust real integers.
  const requested =
    typeof pagina === "number" && Number.isInteger(pagina) ? pagina : 1;
  const current = total === 0 ? 0 : Math.min(Math.max(requested, 1), total);

  // Keep the address in step with the page actually shown (no extra history entry).
  useEffect(() => {
    if (state === "ready" && isTheory && pagina !== undefined) {
      navigate({ search: {}, replace: true });
      return;
    }
    if (
      state === "ready" &&
      !isTheory &&
      total > 0 &&
      pagina !== undefined &&
      pagina !== current
    ) {
      navigate({ search: { pagina: current }, replace: true });
    }
  }, [state, isTheory, total, pagina, current, navigate]);

  const goTo = (n: number) => navigate({ search: { pagina: n } });
  const page = current > 0 ? data?.pages[current - 1] : undefined;

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      {state === "ready" && data ? (
        <Link
          to="/unidades/$unitId"
          params={{ unitId: data.lesson.unitId }}
          className="text-sm font-medium text-primary hover:underline"
        >
          ← {data.lesson.unitTitle}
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
        <p className="mt-8 text-muted-foreground">{t("lessonView.notFound")}</p>
      )}
      {state === "error" && (
        <p className="mt-8 text-sm text-destructive">
          {t("lessonView.loadError")}
        </p>
      )}
      {state === "ready" && data && (
        <>
          <h1 className="mt-8 flex flex-wrap items-center gap-3 font-display text-3xl font-semibold break-words md:text-4xl">
            {data.lesson.title}
            <LessonKindBadge kind={data.lesson.kind} />
          </h1>
          {isTheory && data.lesson.description && (
            <p className="mt-3 whitespace-pre-line text-muted-foreground break-words">
              {data.lesson.description}
            </p>
          )}

          {total === 0 && (
            <p className="mt-6 text-muted-foreground">
              {t("lessonView.empty")}
            </p>
          )}

          {!isTheory && total > 1 && (
            <nav
              aria-label={t("lessonView.pagesNav")}
              className="mt-6 flex flex-wrap gap-2"
            >
              {data.pages.map((p, i) => {
                const n = i + 1;
                const active = n === current;
                return (
                  <Button
                    key={p.id}
                    variant={active ? "default" : "outline"}
                    size="sm"
                    className="h-9 min-w-9 px-3"
                    aria-label={t("lessonView.goToPage", { n })}
                    aria-current={active ? "page" : undefined}
                    onClick={() => goTo(n)}
                  >
                    {n}
                  </Button>
                );
              })}
            </nav>
          )}

          {isTheory && page && (
            <section className="mt-6" aria-label={data.lesson.title}>
              {(page.blocks ?? []).length === 0 ? (
                <p className="text-muted-foreground">{t("lessonView.empty")}</p>
              ) : (
                <BlockRenderer blocks={page.blocks ?? []} />
              )}
            </section>
          )}

          {!isTheory && page && (
            <section
              className="mt-6 rounded-lg border bg-card p-6"
              aria-live="polite"
            >
              <h2 className="font-display text-2xl font-semibold break-words">
                {page.title}
              </h2>
              {page.description && (
                <p className="mt-3 whitespace-pre-line text-muted-foreground break-words">
                  {page.description}
                </p>
              )}
              <BlockRenderer blocks={page.blocks ?? []} />
            </section>
          )}

          {!isTheory && total > 1 && (
            <div className="mt-6 flex items-center justify-between gap-3">
              <div className="min-w-24">
                {current > 1 && (
                  <Button variant="outline" onClick={() => goTo(current - 1)}>
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    {t("lessonView.prev")}
                  </Button>
                )}
              </div>
              <div className="flex min-w-24 justify-end">
                {current < total && (
                  <Button onClick={() => goTo(current + 1)}>
                    {t("lessonView.next")}
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
