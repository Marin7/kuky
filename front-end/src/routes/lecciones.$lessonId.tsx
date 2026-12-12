import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { seo } from "@/lib/seo";
import type { ApiError } from "@/lib/lessons";
import {
  getLessonView,
  type LessonPage,
  type LessonView,
} from "@/lib/lessonPages";
import {
  getCourseOutline,
  getLessonProgress,
  markPageCompleted,
  type CourseOutline as CourseOutlineData,
} from "@/lib/progress";
import { requiredActivityIds, requiredFlipCardIds } from "@/lib/pageProgress";
import { useSignedIn } from "@/lib/useSignedIn";
import { Button } from "@/components/ui/button";
import { LessonKindBadge } from "@/components/lessons/LessonKindBadge";
import { BlockRenderer } from "@/components/lessons/BlockRenderer";
import {
  VocabularyAside,
  VocabularySection,
  LESSON_VOCABULARY_GRID,
  SLIDE_VOCABULARY_GRID,
} from "@/components/lessons/VocabularySection";
import { SlideStage } from "@/components/lessons/SlideStage";
import { VocabularySheetToggle } from "@/components/lessons/VocabularySheetToggle";
import { useSlideFit } from "@/lib/useSlideFit";
import { CompletedBadge } from "@/components/lessons/CompletedBadge";
import { ContinueBar } from "@/components/lessons/ContinueBar";
import { PageCheckProvider } from "@/components/lessons/PageCheckContext";
import { PageNumberButton } from "@/components/lessons/PageNumberButton";
import { SignInToSaveNote } from "@/components/lessons/SignInToSaveNote";
import { CourseOutline } from "@/components/progress/CourseOutline";
import { AudioMuteToggle } from "@/components/lessons/AudioMuteToggle";
import { PageAudioProvider } from "@/components/lessons/PageAudioContext";
import { pageHasAudio } from "@/lib/pageAudio";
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
  const vocabulary = page?.vocabulary ?? [];
  // A page with vocabulary gets a right-hand column for it on wide screens.
  const hasVocabulary = vocabulary.length > 0;
  // Spec 085: a page the teacher presents as a slide (never in a theory lesson, which is one long page).
  const isSlide = !isTheory && page?.presentation === "SLIDE";
  const columnRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Spec 078: progress is only saved (and "Continuar" only shown) for signed-in learners.
  const signedIn = useSignedIn();
  // Spec 085: shown as a slide only when it fits at 60 % or more; otherwise it scrolls like any page.
  const slideActive = useSlideFit(
    isSlide,
    { column: columnRef, top: topRef, bottom: bottomRef },
    [signedIn, page?.id, state],
  );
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

  // The whole course, left of the page on wide screens (signed-in learners only). Refetched on every
  // lesson change so pages completed in the previous lesson show; the old outline stays meanwhile.
  const courseId = data?.lesson.courseId;
  const [outline, setOutline] = useState<CourseOutlineData | null>(null);
  useEffect(() => {
    if (signedIn !== "signedIn" || !courseId) {
      setOutline(null);
      return;
    }
    let alive = true;
    getCourseOutline(courseId)
      .then((o) => {
        if (alive) setOutline(o);
      })
      .catch(() => {
        // Without the outline the lesson still works; the left column just stays empty.
      });
    return () => {
      alive = false;
    };
  }, [courseId, lessonId, signedIn]);
  const showOutline = !!outline && outline.courseId === courseId;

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

  const hasAudio = !!page && pageHasAudio(page.blocks ?? []);

  return (
    // Spec 081: one audio player per shown page, keyed by it, so changing page (or coming back, or
    // reloading) stops any clip and starts unmuted. It wraps the title line too, for the mute toggle.
    <PageAudioProvider key={page?.id ?? "none"}>
      {/* Full page, built to fit a laptop screen: a compact top, the page card only as tall as its
        content, and the navigation bar stuck to the bottom when the page does need to scroll. */}
      {/* With vocabulary, wide screens use three columns: the lesson stays in the centred middle one
        and the vocabulary sits in the space to its right (the lesson only shifts left when that
        space is too narrow for the vocabulary box). */}
      {/* Signed-in learners also get the course outline in the left column (spec 078). */}
      {/* Spec 085: slide pages use a wider middle column (up to a full-size slide), and from the
        moment they fit as a slide the column is exactly one screen tall: title line, the slide
        (which takes all the space left) and the bottom bar — nothing scrolls. */}
      <div
        className={
          hasVocabulary || showOutline
            ? isSlide
              ? SLIDE_VOCABULARY_GRID
              : LESSON_VOCABULARY_GRID
            : undefined
        }
      >
        {showOutline && outline && (
          <CourseOutline
            outline={outline}
            lessonId={lessonId}
            pageId={page?.id}
            completedIds={completedIds}
            className="xl:col-start-1 xl:row-start-1"
          />
        )}
        <div
          ref={columnRef}
          className={
            isSlide
              ? `mx-auto w-full max-w-[calc(1280px+3rem)] px-4 pt-3 sm:px-6 xl:col-start-2 xl:row-start-1 ${slideActive ? "flex h-dvh flex-col" : ""}`
              : "mx-auto w-full max-w-4xl px-4 pt-3 sm:px-6 xl:col-start-2 xl:row-start-1"
          }
        >
          <div ref={topRef} className="shrink-0">
            <div className="flex items-start gap-3">
              {state === "ready" && data && (
                <h1 className="flex min-w-0 flex-wrap items-center gap-3 font-display text-xl font-semibold break-words md:text-2xl">
                  {data.lesson.title}
                  <LessonKindBadge kind={data.lesson.kind} />
                  {isTheory && pageCompleted && <CompletedBadge />}
                </h1>
              )}
              <div className="ml-auto flex shrink-0 items-center gap-1">
                {hasAudio && <AudioMuteToggle />}
                {/* Closing the lesson goes back to its unit (or the courses while it has not loaded). */}
                <Link
                  {...(state === "ready" && data
                    ? {
                        to: "/unidades/$unitId",
                        params: { unitId: data.lesson.unitId },
                      }
                    : { to: "/cursos" })}
                  aria-label={t("lessonView.closeLesson")}
                  title={t("lessonView.closeLesson")}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Link>
              </div>
            </div>
            {/* The page numbers sit with the title line: together they are the top of the page,
            measured to size the slide (spec 085). */}
            {state === "ready" && data && !isTheory && total > 1 && (
              <nav
                aria-label={t("lessonView.pagesNav")}
                className="mt-2 flex flex-wrap gap-1.5"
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
          </div>

          {state === "loading" && (
            <p className="mt-8 animate-pulse text-sm text-muted-foreground">
              {t("common.loading")}
            </p>
          )}
          {state === "notFound" && (
            <p className="mt-8 text-muted-foreground">
              {t("lessonView.notFound")}
            </p>
          )}
          {state === "error" && (
            <p className="mt-8 text-sm text-destructive">
              {t("lessonView.loadError")}
            </p>
          )}
          {state === "ready" && data && (
            <>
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

              {page && (
                // Keyed by page: every page change (including coming back) remounts the activities,
                // so they always start fresh and "Continuar" is gated again (spec 078).
                <PageCompletionProvider key={page.id}>
                  {/* Signed in: one bottom button reads Comprobar, then Continuar. Signed out there is
                    no Continuar, so each activity keeps its own Comprobar. */}
                  <PageCheckProvider enabled={signedIn !== "signedOut"}>
                    {/* Vocabulary: inline below the content on phones/tablets; from `lg` up it is the
                    right-hand column instead (`VocabularyAside`, after this column). */}
                    <div
                      className={
                        slideActive ? "flex min-h-0 flex-1 flex-col" : undefined
                      }
                    >
                      {isTheory ? (
                        <section
                          className="mt-4"
                          aria-label={data.lesson.title}
                        >
                          {(page.blocks ?? []).length === 0 ? (
                            <p className="text-muted-foreground">
                              {t("lessonView.empty")}
                            </p>
                          ) : (
                            <BlockRenderer blocks={page.blocks ?? []} />
                          )}
                          <VocabularySection
                            words={vocabulary}
                            className="xl:hidden"
                          />
                        </section>
                      ) : (
                        // Spec 085: the same card is a scaled 16:9 slide while slideActive, and today's
                        // card otherwise — one element tree, so switching never loses answers.
                        <SlideStage
                          active={slideActive}
                          className={slideActive ? "mt-3 flex-1" : "mt-3"}
                        >
                          <h2 className="flex flex-wrap items-center gap-3 font-display text-xl font-semibold break-words md:text-2xl">
                            {page.title}
                            {pageCompleted && <CompletedBadge />}
                          </h2>
                          {page.description && (
                            <p className="mt-3 whitespace-pre-line text-muted-foreground break-words">
                              {page.description}
                            </p>
                          )}
                          <BlockRenderer blocks={page.blocks ?? []} />
                          {/* On a slide the vocabulary is in the bottom bar instead (below xl). */}
                          <VocabularySection
                            words={vocabulary}
                            className={slideActive ? "hidden" : "xl:hidden"}
                          />
                        </SlideStage>
                      )}
                    </div>

                    {signedIn === "signedIn" && (
                      <BottomBar ref={bottomRef} slide={slideActive}>
                        <div className="flex items-center gap-3">
                          {prevButton && (
                            <div className="shrink-0">{prevButton}</div>
                          )}
                          <div className="min-w-0 flex-1">
                            <PageContinueBar
                              page={page}
                              onContinue={() => continueFrom(page)}
                            />
                          </div>
                          {slideActive && (
                            <VocabularySheetToggle
                              words={vocabulary}
                              className="shrink-0 xl:hidden"
                            />
                          )}
                        </div>
                      </BottomBar>
                    )}
                  </PageCheckProvider>
                </PageCompletionProvider>
              )}

              {signedIn === "unknown" && (prevButton || isSlide) && (
                <BottomBar ref={bottomRef} slide={slideActive}>
                  {prevButton}
                </BottomBar>
              )}

              {/* Spec 085: on a slide page signed-out visitors always get a bottom bar, holding the
                navigation, the "sign in to save" note and the vocabulary button, so nothing follows
                it and the screen-tall slide column never overflows. */}
              {signedIn === "signedOut" && isSlide && (
                <BottomBar ref={bottomRef} slide={slideActive}>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-24">{prevButton}</div>
                    <SignInToSaveNote className="min-w-0 flex-1 text-center" />
                    <div className="flex min-w-24 items-center justify-end gap-2">
                      {slideActive && (
                        <VocabularySheetToggle
                          key={page?.id}
                          words={vocabulary}
                          className="xl:hidden"
                        />
                      )}
                      {current < total && (
                        <Button onClick={() => goTo(current + 1)}>
                          {t("lessonView.next")}
                          <ChevronRight className="ml-1 h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </BottomBar>
              )}

              {signedIn === "signedOut" && !isSlide && (
                <>
                  {!isTheory && total > 1 && (
                    <BottomBar>
                      <div className="flex items-center justify-between gap-3">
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
                    </BottomBar>
                  )}
                  {total > 0 && <SignInToSaveNote />}
                </>
              )}
            </>
          )}
        </div>
        <VocabularyAside
          words={vocabulary}
          className="xl:col-start-3 xl:row-start-1"
        />
      </div>
    </PageAudioProvider>
  );
}

/**
 * Page navigation pinned to the bottom of the screen while the page scrolls under it. On a page shown
 * as a slide (spec 085) it is simply the last row of the screen-tall column instead.
 */
function BottomBar({
  children,
  slide = false,
  ref,
}: {
  children: ReactNode;
  slide?: boolean;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={ref}
      className={
        slide
          ? "-mx-4 mt-3 shrink-0 border-t bg-background px-4 py-2 sm:-mx-6 sm:px-6"
          : "sticky bottom-0 z-10 -mx-4 mt-4 border-t bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6"
      }
    >
      {children}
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
  const blocks = page.blocks ?? [];
  const missing = requiredActivityIds(blocks).filter((id) => !done.has(id));
  const cards = new Set(requiredFlipCardIds(blocks));
  const cardsMissing = missing.some((id) => cards.has(id));
  const activitiesMissing = missing.some((id) => !cards.has(id));
  // Spec 080: the reason names what is still missing — cards, activities, or both.
  const blockedReason =
    cardsMissing && activitiesMissing
      ? t("lessonView.continueBlockedBoth")
      : cardsMissing
        ? t("lessonView.continueBlockedCards")
        : t("lessonView.continueBlocked");
  return (
    <ContinueBar
      canContinue={missing.length === 0}
      blockedReason={blockedReason}
      onContinue={onContinue}
    />
  );
}
