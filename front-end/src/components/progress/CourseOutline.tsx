import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CheckCircle2, ChevronRight, Circle, CircleDot } from "lucide-react";

import { ProgressBar } from "@/components/progress/ProgressBar";
import { courseIcon } from "@/lib/courses";
import type { CourseOutline as Outline, OutlineLesson } from "@/lib/progress";
import { cn } from "@/lib/utils";

/**
 * The whole course left of a lesson page on wide screens (`xl` and up), for signed-in learners:
 * overall progress, then every unit → lesson → page in reading order. The page on screen is
 * highlighted and every completed page carries a green check. The unit and lesson being read start
 * open; the others can be opened to look around or jump to any page. Sticky, scrolling on its own,
 * and the current page is scrolled into view inside it.
 *
 * `completedIds` adds pages completed since the outline was fetched (e.g. "Continuar" within the
 * lesson), so the marks update without a refetch.
 */
export function CourseOutline({
  outline,
  lessonId,
  pageId,
  completedIds,
  className = "",
}: {
  outline: Outline;
  lessonId: string;
  /** The page on screen (none while the lesson has no pages). */
  pageId: string | undefined;
  completedIds: ReadonlySet<string>;
  className?: string;
}) {
  const { t } = useTranslation();
  const isDone = (id: string, completed: boolean) =>
    completed || completedIds.has(id);

  const currentUnitId = outline.units.find((u) =>
    u.lessons.some((l) => l.lessonId === lessonId),
  )?.unitId;

  // Opening follows the reader: the current unit and lesson open whenever they change; whatever
  // else the learner opened stays open.
  const [openUnits, setOpenUnits] = useState<ReadonlySet<string>>(
    () => new Set(currentUnitId ? [currentUnitId] : []),
  );
  const [openLessons, setOpenLessons] = useState<ReadonlySet<string>>(
    () => new Set([lessonId]),
  );
  useEffect(() => {
    if (currentUnitId)
      setOpenUnits((prev) =>
        prev.has(currentUnitId) ? prev : new Set(prev).add(currentUnitId),
      );
    setOpenLessons((prev) =>
      prev.has(lessonId) ? prev : new Set(prev).add(lessonId),
    );
  }, [currentUnitId, lessonId]);

  const toggle =
    (set: (fn: (prev: ReadonlySet<string>) => ReadonlySet<string>) => void) =>
    (id: string) =>
      set((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
  const toggleUnit = toggle(setOpenUnits);
  const toggleLesson = toggle(setOpenLessons);

  // Keep the current page visible inside the outline's own scroll area (never scroll the window).
  const listRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    const list = listRef.current;
    const item = currentRef.current;
    if (!list || !item) return;
    const top =
      item.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (top < 0 || top + item.offsetHeight > list.clientHeight) {
      list.scrollTop += top - list.clientHeight / 3;
    }
  }, [pageId, lessonId]);

  // Totals with the pages completed since the fetch.
  const extra = (lesson: OutlineLesson) =>
    lesson.pages.filter((p) => !p.completed && completedIds.has(p.pageId))
      .length;
  const courseCompleted =
    outline.completedPages +
    outline.units.reduce(
      (n, u) => n + u.lessons.reduce((m, l) => m + extra(l), 0),
      0,
    );

  const icon = courseIcon(outline.courseId);

  return (
    <nav
      aria-label={t("lessonView.outline.label")}
      className={cn(
        "hidden flex-col rounded-lg border bg-card xl:sticky xl:top-3 xl:mx-4 xl:flex xl:max-h-[calc(100vh-1.5rem)] xl:max-w-80 xl:justify-self-end",
        className,
      )}
    >
      <div className="border-b p-3">
        <Link
          to="/cursos/$courseId"
          params={{ courseId: outline.courseId }}
          className="flex items-center gap-2 font-display text-base font-semibold hover:text-primary"
        >
          {icon && (
            <img src={icon} alt="" aria-hidden="true" className="h-6 w-6" />
          )}
          {t("lessonView.outline.course", { name: outline.courseName })}
        </Link>
        <ProgressBar
          completed={courseCompleted}
          total={outline.totalPages}
          size="sm"
          className="mt-2"
        />
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto p-2">
        <ul className="space-y-1">
          {outline.units.map((unit) => {
            const unitOpen = openUnits.has(unit.unitId);
            const unitCompleted =
              unit.completedPages +
              unit.lessons.reduce((n, l) => n + extra(l), 0);
            const unitDone = unitCompleted >= unit.totalPages;
            return (
              <li key={unit.unitId}>
                <button
                  type="button"
                  aria-expanded={unitOpen}
                  onClick={() => toggleUnit(unit.unitId)}
                  className={cn(
                    "flex w-full items-start gap-1.5 rounded-md px-1.5 py-1.5 text-left text-sm font-semibold hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    unit.unitId === currentUnitId && "text-primary",
                  )}
                >
                  <Chevron open={unitOpen} />
                  <span className="min-w-0 flex-1 break-words">
                    {unit.title}
                  </span>
                  <Count
                    done={unitDone}
                    completed={unitCompleted}
                    total={unit.totalPages}
                  />
                </button>
                {unitOpen && (
                  <ul className="mt-0.5 ml-3 space-y-0.5 border-l pl-1.5">
                    {unit.lessons.map((lesson) => {
                      const isCurrentLesson = lesson.lessonId === lessonId;
                      const lessonCompleted =
                        lesson.completedPages + extra(lesson);
                      const lessonDone = lessonCompleted >= lesson.totalPages;
                      // A theory lesson is a single page: the lesson itself is the link.
                      if (lesson.kind === "THEORY") {
                        const only = lesson.pages[0];
                        return (
                          <li key={lesson.lessonId}>
                            <PageLink
                              lessonId={lesson.lessonId}
                              page={undefined}
                              title={lesson.title}
                              current={isCurrentLesson}
                              completed={isDone(only.pageId, only.completed)}
                              linkRef={isCurrentLesson ? currentRef : undefined}
                              bold
                            />
                          </li>
                        );
                      }
                      const lessonOpen = openLessons.has(lesson.lessonId);
                      return (
                        <li key={lesson.lessonId}>
                          <button
                            type="button"
                            aria-expanded={lessonOpen}
                            onClick={() => toggleLesson(lesson.lessonId)}
                            className={cn(
                              "flex w-full items-start gap-1.5 rounded-md px-1.5 py-1 text-left text-sm font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                              isCurrentLesson && "text-primary",
                            )}
                          >
                            <Chevron open={lessonOpen} />
                            <span className="min-w-0 flex-1 break-words">
                              {lesson.title}
                            </span>
                            <Count
                              done={lessonDone}
                              completed={lessonCompleted}
                              total={lesson.totalPages}
                            />
                          </button>
                          {lessonOpen && (
                            <ol className="mt-0.5 ml-3 space-y-0.5">
                              {lesson.pages.map((p, i) => {
                                const current =
                                  isCurrentLesson && p.pageId === pageId;
                                return (
                                  <li key={p.pageId}>
                                    <PageLink
                                      lessonId={lesson.lessonId}
                                      page={i + 1}
                                      title={p.title}
                                      current={current}
                                      completed={isDone(p.pageId, p.completed)}
                                      linkRef={current ? currentRef : undefined}
                                    />
                                  </li>
                                );
                              })}
                            </ol>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <ChevronRight
      aria-hidden="true"
      className={cn(
        "mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
        open && "rotate-90",
      )}
    />
  );
}

/** "n/m" pages, or a green check once everything is completed. */
function Count({
  done,
  completed,
  total,
}: {
  done: boolean;
  completed: number;
  total: number;
}) {
  const { t } = useTranslation();
  return done ? (
    <CheckCircle2
      className="mt-0.5 h-4 w-4 shrink-0 text-green-600"
      aria-label={t("progress.completed")}
    />
  ) : (
    <span
      className="mt-0.5 shrink-0 text-xs font-normal text-muted-foreground tabular-nums"
      aria-label={t("progress.label", { completed, total })}
    >
      {completed}/{total}
    </span>
  );
}

/** One page (or a whole theory lesson): its state icon and title, linking to it. */
function PageLink({
  lessonId,
  page,
  title,
  current,
  completed,
  linkRef,
  bold = false,
}: {
  lessonId: string;
  /** 1-based page number; undefined for a theory lesson (no `?pagina=`). */
  page: number | undefined;
  title: string;
  current: boolean;
  completed: boolean;
  linkRef?: React.Ref<HTMLAnchorElement>;
  bold?: boolean;
}) {
  const { t } = useTranslation();
  const Icon = completed ? CheckCircle2 : current ? CircleDot : Circle;
  return (
    <Link
      ref={linkRef}
      to="/lecciones/$lessonId"
      params={{ lessonId }}
      search={page === undefined ? {} : { pagina: page }}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex items-start gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        bold && "font-medium",
        current
          ? "bg-primary/10 font-semibold text-primary"
          : completed
            ? "text-foreground"
            : "text-muted-foreground",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          completed ? "text-green-600" : current ? "text-primary" : "",
        )}
      />
      <span className="min-w-0 flex-1 break-words">{title}</span>
      {(current || completed) && (
        <span className="sr-only">
          {current && t("lessonView.outline.current")}
          {current && completed && ", "}
          {completed && t("lessonView.outline.completed")}
        </span>
      )}
    </Link>
  );
}
