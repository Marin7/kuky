import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  FileText,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { getCourses, type Course } from "@/lib/courses";
import { getAdminUnits, type AdminUnit } from "@/lib/units";
import {
  LESSON_DESCRIPTION_MAX,
  LESSON_TITLE_MAX,
  createLesson,
  deleteLesson,
  getAdminLessons,
  moveLesson,
  reorderLessons,
  updateLesson,
  type AdminLesson,
  type ApiError,
  type LessonKind,
} from "@/lib/lessons";
import { LessonKindBadge } from "@/components/lessons/LessonKindBadge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { LessonPagesDialog } from "@/components/admin/lessons/LessonPagesDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FormState {
  /** null when creating. */
  lesson: AdminLesson | null;
  title: string;
  description: string;
  /** Only chosen when creating; fixed afterwards. */
  kind: LessonKind;
}

interface MoveState {
  lesson: AdminLesson;
  courseId: string;
  unitId: string;
}

export function LessonsTab() {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [unitsByCourse, setUnitsByCourse] = useState<
    Record<string, AdminUnit[]>
  >({});
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [unitId, setUnitId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<AdminLesson | null>(null);
  const [moving, setMoving] = useState<MoveState | null>(null);
  const [pagesFor, setPagesFor] = useState<AdminLesson | null>(null);

  const errorMessage = (e: unknown) => {
    const err = e as Partial<ApiError> | undefined;
    if (err?.error === "DUPLICATE_LESSON_TITLE") {
      return t("admin.lessons.duplicateTitle");
    }
    if (err?.error === "VALIDATION_ERROR") {
      return t("admin.lessons.validationError");
    }
    return t("admin.lessons.actionError");
  };

  const loadLessons = () =>
    getAdminLessons()
      .then((list) => {
        setLessons(list);
        setError(null);
      })
      .catch(() => setError(t("admin.lessons.loadError")));

  useEffect(() => {
    Promise.all([getCourses(), getAdminLessons()])
      .then(async ([courseList, lessonList]) => {
        const unitLists = await Promise.all(
          courseList.map((c) => getAdminUnits(c.id)),
        );
        const map: Record<string, AdminUnit[]> = {};
        courseList.forEach((c, i) => {
          map[c.id] = unitLists[i];
        });
        setCourses(courseList);
        setUnitsByCourse(map);
        setLessons(lessonList);
        const first =
          courseList.find((c) => map[c.id].length > 0) ?? courseList[0];
        setCourseId(first?.id ?? null);
        setUnitId(first ? (map[first.id][0]?.id ?? null) : null);
      })
      .catch(() => setError(t("admin.lessons.loadError")))
      .finally(() => setLoading(false));
  }, []);

  const units = courseId ? (unitsByCourse[courseId] ?? []) : [];
  const hasAnyUnit = Object.values(unitsByCourse).some((u) => u.length > 0);
  const unitLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.unitId === unitId)
        .sort((a, b) => a.position - b.position),
    [lessons, unitId],
  );

  const selectCourse = (id: string) => {
    setCourseId(id);
    setUnitId(unitsByCourse[id]?.[0]?.id ?? null);
  };

  const runAction = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    }
    await loadLessons();
  };

  const openCreate = () => {
    if (!unitId) return;
    setFormError(null);
    setForm({ lesson: null, title: "", description: "", kind: "REGULAR" });
  };

  const openEdit = (lesson: AdminLesson) => {
    setFormError(null);
    setForm({
      lesson,
      title: lesson.title,
      description: lesson.description,
      kind: lesson.kind,
    });
  };

  const save = async () => {
    if (!form) return;
    const title = form.title.trim();
    const description = form.description.trim();
    if (!title || !description) {
      setFormError(t("admin.lessons.requiredFields"));
      return;
    }
    if (form.lesson === null && !unitId) {
      setFormError(t("admin.lessons.unitRequired"));
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (form.lesson === null) {
        await createLesson(unitId as string, {
          title,
          description,
          kind: form.kind,
        });
      } else if (
        title !== form.lesson.title ||
        description !== form.lesson.description
      ) {
        await updateLesson(form.lesson.id, { title, description });
      }
      setForm(null);
      await loadLessons();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const reorder = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (!unitId || target < 0 || target >= unitLessons.length) return;
    const reordered = [...unitLessons];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    runAction(() =>
      reorderLessons(
        unitId,
        reordered.map((l) => l.id),
      ),
    );
  };

  const openMove = (lesson: AdminLesson) => {
    setFormError(null);
    setMoving({ lesson, courseId: courseId ?? "", unitId: "" });
  };

  const changeMoveCourse = (id: string) => {
    if (!moving) return;
    const first = (unitsByCourse[id] ?? []).find(
      (u) => u.id !== moving.lesson.unitId,
    );
    setMoving({ ...moving, courseId: id, unitId: first?.id ?? "" });
  };

  const confirmMove = async () => {
    if (!moving || !moving.unitId) {
      setFormError(t("admin.lessons.unitRequired"));
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await moveLesson(moving.lesson.id, moving.unitId);
      setMoving(null);
      await loadLessons();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    const lesson = toDelete;
    setToDelete(null);
    if (lesson) runAction(() => deleteLesson(lesson.id));
  };

  const moveTargets = moving
    ? (unitsByCourse[moving.courseId] ?? []).filter(
        (u) => u.id !== moving.lesson.unitId,
      )
    : [];

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {t("admin.lessons.description")}
      </p>

      {loading ? (
        <p className="text-sm text-muted-foreground animate-pulse">
          {t("admin.lessons.loading")}
        </p>
      ) : !hasAnyUnit ? (
        <p className="text-sm text-muted-foreground">
          {error ?? t("admin.lessons.noUnits")}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap gap-4">
              <div className="w-40 space-y-1.5">
                <Label htmlFor="lessons-course">
                  {t("admin.lessons.courseLabel")}
                </Label>
                <Select
                  value={courseId ?? undefined}
                  onValueChange={selectCourse}
                >
                  <SelectTrigger id="lessons-course">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-64 space-y-1.5">
                <Label htmlFor="lessons-unit">
                  {t("admin.lessons.unitLabel")}
                </Label>
                <Select
                  value={unitId ?? undefined}
                  onValueChange={(v) => setUnitId(v)}
                  disabled={units.length === 0}
                >
                  <SelectTrigger id="lessons-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={openCreate} disabled={!unitId}>
              <Plus className="mr-2 h-4 w-4" />
              {t("admin.lessons.add")}
            </Button>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          {units.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("admin.lessons.noUnitsInCourse")}
            </p>
          ) : unitLessons.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("admin.lessons.empty")}
            </p>
          ) : (
            <ol className="space-y-3">
              {unitLessons.map((lesson, index) => (
                <li key={lesson.id}>
                  <Card>
                    <CardContent className="flex items-start gap-4 p-4">
                      <span className="mt-0.5 w-6 shrink-0 text-sm font-semibold text-muted-foreground">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-medium break-words">
                          {lesson.title}
                          <LessonKindBadge kind={lesson.kind} />
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground break-words">
                          {lesson.description}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPagesFor(lesson)}
                        >
                          <FileText className="mr-1.5 h-4 w-4" />
                          {t("admin.lessons.pagesButton")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("admin.lessons.moveUp")}
                          disabled={index === 0}
                          onClick={() => reorder(index, -1)}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("admin.lessons.moveDown")}
                          disabled={index === unitLessons.length - 1}
                          onClick={() => reorder(index, 1)}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("admin.lessons.moveTo")}
                          onClick={() => openMove(lesson)}
                        >
                          <ArrowRightLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("admin.lessons.edit")}
                          onClick={() => openEdit(lesson)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("admin.lessons.delete")}
                          onClick={() => setToDelete(lesson)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {form?.lesson
                ? t("admin.lessons.editTitle")
                : t("admin.lessons.createTitle")}
            </DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="lesson-title">
                  {t("admin.lessons.titleLabel")}
                </Label>
                <Input
                  id="lesson-title"
                  value={form.title}
                  maxLength={LESSON_TITLE_MAX}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              {form.lesson === null && (
                <div className="space-y-1.5">
                  <Label>{t("admin.lessons.kindLabel")}</Label>
                  <RadioGroup
                    value={form.kind}
                    onValueChange={(v) =>
                      setForm({ ...form, kind: v as LessonKind })
                    }
                    className="flex gap-6"
                  >
                    <div className="flex items-center gap-2">
                      <RadioGroupItem
                        value="REGULAR"
                        id="lesson-kind-regular"
                      />
                      <Label htmlFor="lesson-kind-regular">
                        {t("admin.lessons.kindRegular")}
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value="THEORY" id="lesson-kind-theory" />
                      <Label htmlFor="lesson-kind-theory">
                        {t("admin.lessons.kindTheory")}
                      </Label>
                    </div>
                  </RadioGroup>
                  <p className="text-xs text-muted-foreground">
                    {t("admin.lessons.kindHelp")}
                  </p>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="lesson-description">
                  {t("admin.lessons.descriptionLabel")}
                </Label>
                <Textarea
                  id="lesson-description"
                  value={form.description}
                  maxLength={LESSON_DESCRIPTION_MAX}
                  rows={4}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {form.description.length}/{LESSON_DESCRIPTION_MAX}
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

      <Dialog
        open={moving !== null}
        onOpenChange={(o) => !o && setMoving(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.lessons.moveTitle")}</DialogTitle>
          </DialogHeader>
          {moving && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="move-course">
                  {t("admin.lessons.courseLabel")}
                </Label>
                <Select
                  value={moving.courseId}
                  onValueChange={changeMoveCourse}
                >
                  <SelectTrigger id="move-course">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="move-unit">
                  {t("admin.lessons.unitLabel")}
                </Label>
                <Select
                  value={moving.unitId || undefined}
                  onValueChange={(v) => setMoving({ ...moving, unitId: v })}
                  disabled={moveTargets.length === 0}
                >
                  <SelectTrigger id="move-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {moveTargets.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {formError && (
                <p className="text-sm text-destructive">{formError}</p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoving(null)}>
              {t("admin.lessons.cancel")}
            </Button>
            <Button onClick={confirmMove} disabled={saving || !moving?.unitId}>
              {t("admin.lessons.move")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <LessonPagesDialog lesson={pagesFor} onClose={() => setPagesFor(null)} />

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.lessons.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.lessons.deleteBody", { title: toDelete?.title ?? "" })}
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
    </div>
  );
}
