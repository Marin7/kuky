import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { ApiError } from "@/lib/lessons";
import {
  LESSON_PAGE_DESCRIPTION_MAX,
  LESSON_PAGE_MAX,
  LESSON_PAGE_TITLE_MAX,
  createLessonPage,
  deleteLessonPage,
  getAdminLessonPages,
  updateLessonPage,
  type AdminLessonPage,
} from "@/lib/lessonPages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  lesson: { id: string; title: string } | null;
  onClose: () => void;
}

interface FormState {
  /** null when creating. */
  page: AdminLessonPage | null;
  title: string;
  description: string;
}

export function LessonPagesDialog({ lesson, onClose }: Props) {
  const { t } = useTranslation();
  const [pages, setPages] = useState<AdminLessonPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<AdminLessonPage | null>(null);

  const lessonId = lesson?.id ?? null;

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
    setForm(null);
    setFormError(null);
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

  const openCreate = () => {
    setFormError(null);
    setForm({ page: null, title: "", description: "" });
  };

  const openEdit = (page: AdminLessonPage) => {
    setFormError(null);
    setForm({ page, title: page.title, description: page.description });
  };

  const save = async () => {
    if (!form || !lessonId) return;
    const title = form.title.trim();
    const description = form.description.trim();
    if (!title) {
      setFormError(t("admin.lessons.pageTitleRequired"));
      return;
    }
    setSaving(true);
    try {
      if (form.page) {
        await updateLessonPage(form.page.id, { title, description });
      } else {
        await createLessonPage(lessonId, { title, description });
      }
      setForm(null);
      await load(lessonId);
    } catch (e) {
      setFormError(errorMessage(e));
      // The list may be stale (e.g. another tab filled the lesson): refresh it.
      if ((e as ApiError | undefined)?.error === "LESSON_PAGE_LIMIT_REACHED") {
        await load(lessonId);
      }
    } finally {
      setSaving(false);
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

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {t("admin.lessons.pagesCount", {
                count: pages.length,
                max: LESSON_PAGE_MAX,
              })}
            </p>
            <Button onClick={openCreate} disabled={loading || atLimit}>
              <Plus className="mr-2 h-4 w-4" />
              {t("admin.lessons.pagesAdd")}
            </Button>
          </div>
          {atLimit && (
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
              {pages.map((page) => (
                <li
                  key={page.id}
                  className="flex items-start gap-3 rounded-md border p-3"
                >
                  <span className="mt-0.5 w-6 shrink-0 text-sm font-semibold text-muted-foreground">
                    {page.position}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium break-words">{page.title}</p>
                    {page.description && (
                      <p className="mt-1 text-sm text-muted-foreground break-words">
                        {page.description}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.lessons.edit")}
                      onClick={() => openEdit(page)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.lessons.delete")}
                      onClick={() => setToDelete(page)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {form?.page
                ? t("admin.lessons.pageEditTitle")
                : t("admin.lessons.pageCreateTitle")}
            </DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="lesson-page-title">
                  {t("admin.lessons.pageTitleLabel")}
                </Label>
                <Input
                  id="lesson-page-title"
                  value={form.title}
                  maxLength={LESSON_PAGE_TITLE_MAX}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lesson-page-description">
                  {t("admin.lessons.pageDescriptionLabel")}
                </Label>
                <Textarea
                  id="lesson-page-description"
                  value={form.description}
                  maxLength={LESSON_PAGE_DESCRIPTION_MAX}
                  rows={4}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {form.description.length}/{LESSON_PAGE_DESCRIPTION_MAX}
                </p>
              </div>
              {formError && (
                <p className="text-sm text-destructive">{formError}</p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              {t("admin.lessons.cancel")}
            </Button>
            <Button onClick={save} disabled={saving}>
              {t("admin.lessons.save")}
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
