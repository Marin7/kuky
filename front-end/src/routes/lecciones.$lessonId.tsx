import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { seo } from "@/lib/seo";
import type { ApiError } from "@/lib/lessons";
import {
  getLessonView,
  type LessonPage,
  type LessonView,
} from "@/lib/lessonPages";
import { getLessonProgress, markPageCompleted } from "@/lib/progress";
import { requiredActivityIds } from "@/lib/pageProgress";
import { useSignedIn } from "@/lib/useSignedIn";
import { Button } from "@/components/ui/button";
import { LessonKindBadge } from "@/components/lessons/LessonKindBadge";
import { BlockRenderer } from "@/components/lessons/BlockRenderer";
import { CompletedBadge } from "@/components/lessons/CompletedBadge";
import { ContinueBar } from "@/components/lessons/ContinueBar";
import { PageNumberButton } from "@/components/lessons/PageNumberButton";
import { SignInToSaveNote } from "@/components/lessons/SignInToSaveNote";
import {
  PageCompletionProvider,
  useDoneActivityIds,
} from "@/components/lessons/PageCompletionContext";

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

  // Spec 078: progress is only saved (and "Continuar" only shown) for signed-in learners.
  const signedIn = useSignedIn();
  const [completedIds, setCompletedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  useEffect(() => {
    setCompletedIds(new Set());
    if (signedIn !== "signedIn") return;
    let alive = true;
    getLessonProgress(lessonId)
      .then((p) => {
        if (alive) setCompletedIds(new Set(p.completedPageIds));
      })
      .catch(() => {
        // Without progress the page still works; it just shows no completed marks.
      });
    return () => {
      alive = false;
    };
  }, [lessonId, signedIn]);

  const pageCompleted = page ? completedIds.has(page.id) : false;

  // Record the page, then move on: next page → next lesson with pages → the unit page.
  const continueFrom = async (p: LessonPage) => {
    await markPageCompleted(p.id);
    setCompletedIds((prev) => new Set(prev).add(p.id));
    if (!data) return;
    if (!isTheory && current < total) {
      await goTo(current + 1);
    } else if (data.lesson.nextLessonId) {
      await navigate({
        to: "/lecciones/$lessonId",
        params: { lessonId: data.lesson.nextLessonId },
        search: {},
      });
    } else {
      await navigate({
        to: "/unidades/$unitId",
        params: { unitId: data.lesson.unitId },
      });
    }
    window.scrollTo({ top: 0 });
  };

  const prevButton =
    !isTheory && current > 1 ? (
      <Button variant="outline" onClick={() => goTo(current - 1)}>
        <ChevronLeft className="mr-1 h-4 w-4" />
        {t("lessonView.prev")}
      </Button>
    ) : null;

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
            {isTheory && pageCompleted && <CompletedBadge />}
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
              {data.pages.map((p, i) => (
                <PageNumberButton
                  key={p.id}
                  n={i + 1}
                  active={i + 1 === current}
                  completed={completedIds.has(p.id)}
                  onClick={() => goTo(i + 1)}
                />
              ))}
            </nav>
          )}

          {page && (
            // Keyed by page: every page change (including coming back) remounts the activities,
            // so they always start fresh and "Continuar" is gated again (spec 078).
            <PageCompletionProvider key={page.id}>
              {isTheory ? (
                <section className="mt-6" aria-label={data.lesson.title}>
                  {(page.blocks ?? []).length === 0 ? (
                    <p className="text-muted-foreground">
                      {t("lessonView.empty")}
                    </p>
                  ) : (
                    <BlockRenderer blocks={page.blocks ?? []} />
                  )}
                </section>
              ) : (
                <section
                  className="mt-6 rounded-lg border bg-card p-6"
                  aria-live="polite"
                >
                  <h2 className="flex flex-wrap items-center gap-3 font-display text-2xl font-semibold break-words">
                    {page.title}
                    {pageCompleted && <CompletedBadge />}
                  </h2>
                  {page.description && (
                    <p className="mt-3 whitespace-pre-line text-muted-foreground break-words">
                      {page.description}
                    </p>
                  )}
                  <BlockRenderer blocks={page.blocks ?? []} />
                </section>
              )}

              {signedIn === "signedIn" && (
                <div className="mt-6 flex items-start justify-between gap-3">
                  <div className="min-w-24">{prevButton}</div>
                  <PageContinueBar
                    page={page}
                    onContinue={() => continueFrom(page)}
                  />
                </div>
              )}
            </PageCompletionProvider>
          )}

          {signedIn === "unknown" && prevButton && (
            <div className="mt-6">{prevButton}</div>
          )}

          {signedIn === "signedOut" && (
            <>
              {!isTheory && total > 1 && (
                <div className="mt-6 flex items-center justify-between gap-3">
                  <div className="min-w-24">{prevButton}</div>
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
              {total > 0 && <SignInToSaveNote />}
            </>
          )}
        </>
      )}
    </div>
  );
}

/** "Continuar" for the page on screen, enabled once every activity shown on it is completed. */
function PageContinueBar({
  page,
  onContinue,
}: {
  page: LessonPage;
  onContinue: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const done = useDoneActivityIds();
  const canContinue = requiredActivityIds(page.blocks ?? []).every((id) =>
    done.has(id),
  );
  return (
    <ContinueBar
      canContinue={canContinue}
      blockedReason={t("lessonView.continueBlocked")}
      onContinue={onContinue}
    />
  );
}
