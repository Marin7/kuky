import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { getCourses, type Course } from "@/lib/courses";
import {
  UNIT_DESCRIPTION_MAX,
  UNIT_TITLE_MAX,
  createUnit,
  deleteUnit,
  getAdminUnits,
  moveUnit,
  reorderUnits,
  updateUnit,
  type AdminUnit,
  type ApiError,
} from "@/lib/units";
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
  unit: AdminUnit | null;
  title: string;
  description: string;
  courseId: string;
}

export function UnitsTab() {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [units, setUnits] = useState<AdminUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<AdminUnit | null>(null);

  const errorMessage = (e: unknown) => {
    const err = e as Partial<ApiError> | undefined;
    if (err?.error === "DUPLICATE_UNIT_TITLE") {
      return t("admin.units.duplicateTitle");
    }
    if (err?.error === "UNIT_HAS_LESSONS") {
      return t("admin.lessons.unitHasLessons");
    }
    if (err?.error === "VALIDATION_ERROR") {
      return t("admin.units.validationError");
    }
    return t("admin.units.actionError");
  };

  useEffect(() => {
    getCourses()
      .then((list) => {
        setCourses(list);
        setCourseId(list[0]?.id ?? null);
        if (list.length === 0) setLoading(false);
      })
      .catch(() => {
        setError(t("admin.units.loadError"));
        setLoading(false);
      });
  }, []);

  const load = (id: string) => {
    setLoading(true);
    getAdminUnits(id)
      .then((list) => {
        setUnits(list);
        setError(null);
      })
      .catch(() => setError(t("admin.units.loadError")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (courseId) load(courseId);
  }, [courseId]);

  const runAction = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    }
    if (courseId) load(courseId);
  };

  const openCreate = () => {
    if (!courseId) return;
    setFormError(null);
    setForm({ unit: null, title: "", description: "", courseId });
  };

  const openEdit = (unit: AdminUnit) => {
    setFormError(null);
    setForm({
      unit,
      title: unit.title,
      description: unit.description,
      courseId: unit.courseId,
    });
  };

  const save = async () => {
    if (!form) return;
    const title = form.title.trim();
    const description = form.description.trim();
    if (!title || !description) {
      setFormError(t("admin.units.requiredFields"));
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (form.unit === null) {
        await createUnit(form.courseId, { title, description });
      } else {
        const unit = form.unit;
        if (title !== unit.title || description !== unit.description) {
          await updateUnit(unit.id, { title, description });
        }
        if (form.courseId !== unit.courseId) {
          await moveUnit(unit.id, form.courseId);
        }
      }
      setForm(null);
      if (courseId) load(courseId);
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (!courseId || target < 0 || target >= units.length) return;
    const reordered = [...units];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    runAction(() =>
      reorderUnits(
        courseId,
        reordered.map((u) => u.id),
      ),
    );
  };

  const confirmDelete = () => {
    const unit = toDelete;
    setToDelete(null);
    if (unit) runAction(() => deleteUnit(unit.id));
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {t("admin.units.description")}
      </p>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-48 space-y-1.5">
          <Label htmlFor="units-course">{t("admin.units.courseLabel")}</Label>
          <Select
            value={courseId ?? undefined}
            onValueChange={(v) => setCourseId(v)}
          >
            <SelectTrigger id="units-course">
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
        <Button onClick={openCreate} disabled={!courseId}>
          <Plus className="mr-2 h-4 w-4" />
          {t("admin.units.add")}
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground animate-pulse">
          {t("admin.units.loading")}
        </p>
      ) : units.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("admin.units.empty")}
        </p>
      ) : (
        <ol className="space-y-3">
          {units.map((unit, index) => (
            <li key={unit.id}>
              <Card>
                <CardContent className="flex items-start gap-4 p-4">
                  <span className="mt-0.5 w-6 shrink-0 text-sm font-semibold text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium break-words">{unit.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground break-words">
                      {unit.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.units.moveUp")}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.units.moveDown")}
                      disabled={index === units.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.units.edit")}
                      onClick={() => openEdit(unit)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("admin.units.delete")}
                      onClick={() => setToDelete(unit)}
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

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {form?.unit
                ? t("admin.units.editTitle")
                : t("admin.units.createTitle")}
            </DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="unit-title">
                  {t("admin.units.titleLabel")}
                </Label>
                <Input
                  id="unit-title"
                  value={form.title}
                  maxLength={UNIT_TITLE_MAX}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="unit-description">
                  {t("admin.units.descriptionLabel")}
                </Label>
                <Textarea
                  id="unit-description"
                  value={form.description}
                  maxLength={UNIT_DESCRIPTION_MAX}
                  rows={4}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {form.description.length}/{UNIT_DESCRIPTION_MAX}
                </p>
              </div>
              {form.unit && (
                <div className="space-y-1.5">
                  <Label htmlFor="unit-course">
                    {t("admin.units.courseField")}
                  </Label>
                  <Select
                    value={form.courseId}
                    onValueChange={(v) => setForm({ ...form, courseId: v })}
                  >
                    <SelectTrigger id="unit-course">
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
              )}
              {formError && (
                <p className="text-sm text-destructive">{formError}</p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              {t("admin.units.cancel")}
            </Button>
            <Button onClick={save} disabled={saving}>
              {t("admin.units.save")}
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
            <AlertDialogTitle>{t("admin.units.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.units.deleteBody", { title: toDelete?.title ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.units.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              {t("admin.units.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
