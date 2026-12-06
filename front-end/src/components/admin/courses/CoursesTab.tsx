import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  createCourse,
  deleteCourse,
  getAdminCourses,
  reorderCourses,
  updateCourse,
  type ApiError,
  type Course,
} from "@/lib/courses";
import { CourseIcon } from "@/components/courses/CourseIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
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

export function CoursesTab() {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // create form
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editIcon, setEditIcon] = useState<File | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);

  const load = () =>
    getAdminCourses()
      .then(setCourses)
      .catch(() => setError(t("admin.courses.loadError")))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const messageOf = (e: unknown) =>
    (e as Partial<ApiError>)?.message ?? t("admin.courses.actionError");

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await load();
      return true;
    } catch (e) {
      setError(messageOf(e));
      return false;
    }
  };

  const onCreate = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!name.trim()) return setError(t("admin.courses.nameRequired"));
    if (!icon) return setError(t("admin.courses.iconRequired"));
    setSubmitting(true);
    const ok = await run(() => createCourse(name, icon));
    setSubmitting(false);
    if (ok) {
      setName("");
      setIcon(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const startEdit = (c: Course) => {
    setEditingId(c.id);
    setEditName(c.name);
    setEditIcon(null);
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return setError(t("admin.courses.nameRequired"));
    if (await run(() => updateCourse(id, editName, editIcon))) {
      setEditingId(null);
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= courses.length) return;
    const next = [...courses];
    [next[index], next[target]] = [next[target], next[index]];
    run(() => reorderCourses(next.map((c) => c.id)));
  };

  return (
    <div className="space-y-8">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardContent className="p-6">
          <h2 className="font-display text-xl font-semibold">
            {t("admin.courses.newTitle")}
          </h2>
          <form
            onSubmit={onCreate}
            className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="course-name">
                {t("admin.courses.nameLabel")}
              </Label>
              <Input
                id="course-name"
                value={name}
                maxLength={40}
                placeholder={t("admin.courses.namePlaceholder")}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="course-icon">
                {t("admin.courses.iconLabel")}
              </Label>
              <Input
                id="course-icon"
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setIcon(e.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">
                {t("admin.courses.iconHint")}
              </p>
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? t("admin.courses.creating")
                : t("admin.courses.create")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <section>
        <h2 className="font-display text-xl font-semibold">
          {t("admin.courses.listTitle")}
        </h2>
        {loading ? (
          <p className="mt-4 animate-pulse text-sm text-muted-foreground">
            {t("admin.courses.loading")}
          </p>
        ) : courses.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {t("admin.courses.empty")}
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {courses.map((c, index) => (
              <li key={c.id}>
                <Card>
                  <CardContent className="flex flex-wrap items-center gap-4 p-4">
                    <CourseIcon course={c} />
                    {editingId === c.id ? (
                      <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
                        <Input
                          aria-label={t("admin.courses.nameLabel")}
                          className="max-w-[12rem]"
                          value={editName}
                          maxLength={40}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            {t("admin.courses.replaceIcon")}
                          </Label>
                          <Input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) =>
                              setEditIcon(e.target.files?.[0] ?? null)
                            }
                          />
                        </div>
                        <Button size="sm" onClick={() => saveEdit(c.id)}>
                          {t("admin.courses.save")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingId(null)}
                        >
                          {t("admin.courses.cancel")}
                        </Button>
                      </div>
                    ) : (
                      <>
                        <span className="flex-1 font-medium">{c.name}</span>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={index === 0}
                            onClick={() => move(index, -1)}
                          >
                            {t("admin.courses.moveUp")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={index === courses.length - 1}
                            onClick={() => move(index, 1)}
                          >
                            {t("admin.courses.moveDown")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startEdit(c)}
                          >
                            {t("admin.courses.edit")}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setDeleting(c)}
                          >
                            {t("admin.courses.delete")}
                          </Button>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.courses.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} — {t("admin.courses.deleteDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.courses.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const c = deleting;
                setDeleting(null);
                if (c) run(() => deleteCourse(c.id));
              }}
            >
              {t("admin.courses.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
