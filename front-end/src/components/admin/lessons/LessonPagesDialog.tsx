import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import type { ApiError, LessonKind } from "@/lib/lessons";
import {
  LESSON_PAGE_MAX,
  createLessonPage,
  deleteLessonPage,
  getAdminLessonPages,
  reorderLessonPages,
  type AdminLessonPage,
} from "@/lib/lessonPages";
import { Button } from "@/components/ui/button";
import { PageStatusBadge } from "./PageStatusBadge";
import { PresentationBadge } from "./PresentationBadge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Props {
  /** The lesson whose pages are managed; null closes the dialog. */
  lesson: { id: string; title: string; kind: LessonKind } | null;
  onClose: () => void;
}

/**
 * Lists a lesson's pages with just Edit and Delete per page. Title, description and content are
 * all edited in the page builder (`/panel/paginas/{pageId}`); a new page is created with a
 * placeholder title and opened straight in the builder.
 */
export function LessonPagesDialog({ lesson, onClose }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [pages, setPages] = useState<AdminLessonPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminLessonPage | null>(null);

  const lessonId = lesson?.id ?? null;
  const isTheory = lesson?.kind === "THEORY";

  const errorMessage = (e: unknown): string => {
    const code = (e as ApiError | undefined)?.error;
    if (code === "LESSON_PAGE_LIMIT_REACHED") {
      return t("admin.lessons.pagesLimit", { max: LESSON_PAGE_MAX });
    }
    if (code === "VALIDATION_ERROR") {
      return t("admin.lessons.pagesValidationError");
    }
    return t("admin.lessons.pagesActionError");
  };

  const load = (id: string) =>
    getAdminLessonPages(id)
      .then((list) => {
        setPages(list);
        setError(null);
      })
      .catch(() => setError(t("admin.lessons.pagesLoadError")));

  useEffect(() => {
    setToDelete(null);
    setError(null);
    if (!lessonId) {
      setPages([]);
      return;
    }
    setLoading(true);
    load(lessonId).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  const atLimit = pages.length >= LESSON_PAGE_MAX;

  const createPage = async () => {
    if (!lessonId) return;
    setCreating(true);
    setError(null);
    try {
      const page = await createLessonPage(lessonId, {
        title: t("admin.lessons.pageDefaultTitle", { n: pages.length + 1 }),
        description: "",
      });
      await navigate({
        to: "/panel/paginas/$pageId",
        params: { pageId: page.id },
      });
    } catch (e) {
      setError(errorMessage(e));
      // The list may be stale (e.g. another tab filled the lesson): refresh it.
      await load(lessonId);
    } finally {
      setCreating(false);
    }
  };

  const move = async (index: number, delta: -1 | 1) => {
    if (!lessonId || moving) return;
    const target = index + delta;
    if (target < 0 || target >= pages.length) return;
    const ids = pages.map((p) => p.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setMoving(true);
    setError(null);
    try {
      setPages(await reorderLessonPages(lessonId, ids));
    } catch (e) {
      setError(errorMessage(e));
      await load(lessonId);
    } finally {
      setMoving(false);
    }
  };

  const confirmDelete = async () => {
    const page = toDelete;
    setToDelete(null);
    if (!page || !lessonId) return;
    try {
      await deleteLessonPage(page.id);
      await load(lessonId);
    } catch (e) {
      setError(errorMessage(e));
      await load(lessonId);
    }
  };

  return (
    <>
      <Dialog open={lesson !== null} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="break-words">
              {t("admin.lessons.pagesTitle", { title: lesson?.title ?? "" })}
            </DialogTitle>
            <DialogDescription>
              {t("admin.lessons.pagesDescription")}
            </DialogDescription>
          </DialogHeader>

          {isTheory ? (
            <p className="text-sm text-muted-foreground">
              {t("admin.lessons.theoryNote")}
            </p>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {t("admin.lessons.pagesCount", {
                  count: pages.length,
                  max: LESSON_PAGE_MAX,
                })}
              </p>
              <Button
                onClick={createPage}
                disabled={loading || creating || atLimit}
              >
                <Plus className="mr-2 h-4 w-4" />
                {t("admin.lessons.pagesAdd")}
              </Button>
            </div>
          )}
          {!isTheory && atLimit && (
            <p className="text-sm text-muted-foreground">
              {t("admin.lessons.pagesLimit", { max: LESSON_PAGE_MAX })}
            </p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}

          {loading ? (
            <p className="animate-pulse text-sm text-muted-foreground">
              {t("admin.lessons.loading")}
            </p>
          ) : pages.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("admin.lessons.pagesEmpty")}
            </p>
          ) : (
            <ol className="space-y-2">
              {pages.map((page, index) => (
                <li
                  key={page.id}
                  className="flex items-start gap-3 rounded-md border p-3"
                >
                  <span className="mt-0.5 w-6 shrink-0 text-sm font-semibold text-muted-foreground">
                    {page.position}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium break-words">{page.title}</p>
                      <PageStatusBadge status={page.status} />
                      {page.presentation === "SLIDE" && <PresentationBadge />}
                    </div>
                    {page.description && (
                      <p className="mt-1 text-sm text-muted-foreground break-words">
                        {page.description}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {!isTheory && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("admin.lessons.moveUp")}
                          title={t("admin.lessons.moveUp")}
                          disabled={index === 0 || moving}
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("admin.lessons.moveDown")}
                          title={t("admin.lessons.moveDown")}
                          disabled={index === pages.length - 1 || moving}
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    <Button variant="ghost" size="icon" asChild>
                      <Link
                        to="/panel/paginas/$pageId"
                        params={{ pageId: page.id }}
                        aria-label={t("admin.lessons.edit")}
                        title={t("admin.lessons.edit")}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    {!isTheory && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("admin.lessons.delete")}
                        title={t("admin.lessons.delete")}
                        onClick={() => setToDelete(page)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              {t("admin.lessons.pagesClose")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.lessons.pageDeleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.lessons.pageDeleteBody", {
                title: toDelete?.title ?? "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.lessons.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              {t("admin.lessons.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
