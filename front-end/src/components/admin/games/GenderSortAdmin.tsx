import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  adminCreateGenderSortSet,
  adminDeleteGenderSortSet,
  adminGetGenderSortSet,
  adminListGenderSortSets,
  adminMoveGenderSortSet,
  adminUpdateGenderSortSet,
  type AdminGenderSortSet,
  type ApiError,
  type GenderSortInput,
} from "@/lib/genderSort";
import { GenderSortForm } from "./GenderSortForm";

/** The teacher's list of "¿El o la?" word sets (spec 093): create, edit, reorder, delete, try. */
export function GenderSortAdmin() {
  const { t } = useTranslation();
  const [sets, setSets] = useState<AdminGenderSortSet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<{
    set: AdminGenderSortSet | null;
    key: number;
  } | null>(null);
  const [toDelete, setToDelete] = useState<AdminGenderSortSet | null>(null);
  const [busy, setBusy] = useState(false);

  const errorMessage = useCallback(
    (e: unknown) => {
      const err = e as Partial<ApiError> | undefined;
      if (err?.error === "GENDER_SORT_SET_NOT_FOUND")
        return t("admin.games.genderSort.errors.notFound");
      if (err?.error === "VALIDATION_ERROR")
        return err.message || t("admin.games.genderSort.errors.validation");
      return t("admin.games.genderSort.errors.action");
    },
    [t],
  );

  const load = useCallback(() => {
    adminListGenderSortSets()
      .then((list) => {
        setSets(list);
        setError(null);
      })
      .catch(() => setError(t("admin.games.genderSort.errors.load")));
  }, [t]);

  useEffect(load, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (Array.isArray(result)) setSets(result as AdminGenderSortSet[]);
      else load();
    } catch (e) {
      setError(errorMessage(e));
      load();
    } finally {
      setBusy(false);
    }
  };

  const openEdit = async (w: AdminGenderSortSet) => {
    setBusy(true);
    try {
      const fresh = await adminGetGenderSortSet(w.id);
      setForm({ set: fresh, key: Date.now() });
    } catch (e) {
      setError(errorMessage(e));
      load();
    } finally {
      setBusy(false);
    }
  };

  const save = async (input: GenderSortInput): Promise<string | null> => {
    try {
      if (form?.set) await adminUpdateGenderSortSet(form.set.id, input);
      else await adminCreateGenderSortSet(input);
      setForm(null);
      load();
      return null;
    } catch (e) {
      if ((e as ApiError)?.error === "GENDER_SORT_SET_NOT_FOUND") {
        setForm(null);
        load();
      }
      return errorMessage(e);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h2 className="font-display text-xl font-semibold">
            {t("admin.games.genderSort.title")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("admin.games.genderSort.description")}
          </p>
        </div>
        <Button
          onClick={() => setForm({ set: null, key: Date.now() })}
          className="gap-2"
        >
          <Plus aria-hidden className="h-4 w-4" />
          {t("admin.games.genderSort.add")}
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {sets && sets.length === 0 && (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          {t("admin.games.genderSort.empty")}
        </p>
      )}

      {sets && sets.length > 0 && (
        <ol className="flex flex-col gap-2">
          {sets.map((w, i) => (
            <li key={w.id}>
              <SetRow
                set={w}
                count={sets.length}
                busy={busy}
                onUp={
                  i > 0
                    ? () =>
                        run(() => adminMoveGenderSortSet(w.id, w.position - 1))
                    : undefined
                }
                onDown={
                  i < sets.length - 1
                    ? () =>
                        run(() => adminMoveGenderSortSet(w.id, w.position + 1))
                    : undefined
                }
                onMoveTo={(position) =>
                  run(() => adminMoveGenderSortSet(w.id, position))
                }
                onEdit={() => void openEdit(w)}
                onDelete={() => setToDelete(w)}
              />
            </li>
          ))}
        </ol>
      )}

      {form && (
        <GenderSortForm
          key={form.key}
          set={form.set}
          open
          onOpenChange={(open) => !open && setForm(null)}
          onSave={save}
        />
      )}

      <AlertDialog
        open={!!toDelete}
        onOpenChange={(open) => !open && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.games.genderSort.deleteTitle", {
                n: toDelete?.position ?? "",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.games.genderSort.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("admin.games.genderSort.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const target = toDelete;
                setToDelete(null);
                if (target) void run(() => adminDeleteGenderSortSet(target.id));
              }}
            >
              {t("admin.games.genderSort.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

interface RowProps {
  set: AdminGenderSortSet;
  count: number;
  busy: boolean;
  onUp?: () => void;
  onDown?: () => void;
  onMoveTo: (position: number) => void;
  onEdit: () => void;
  onDelete: () => void;
}

function SetRow({
  set,
  count,
  busy,
  onUp,
  onDown,
  onMoveTo,
  onEdit,
  onDelete,
}: RowProps) {
  const { t } = useTranslation();
  const [target, setTarget] = useState(String(set.position));

  useEffect(() => setTarget(String(set.position)), [set.position]);

  const parsed = Number.parseInt(target, 10);
  const canMove =
    Number.isFinite(parsed) && parsed !== set.position && count > 1;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex shrink-0 items-center gap-1 sm:flex-col">
          <span className="w-10 text-center font-display text-lg font-semibold text-muted-foreground">
            {set.position}
          </span>
          <div className="flex gap-1 sm:flex-col">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              disabled={!onUp || busy}
              onClick={onUp}
              aria-label={t("admin.games.genderSort.moveUp")}
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              disabled={!onDown || busy}
              onClick={onDown}
              aria-label={t("admin.games.genderSort.moveDown")}
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold">
            {t("admin.games.genderSort.setN", { n: set.position })}
            <span className="font-normal text-muted-foreground">
              {" · "}
              {set.topic || t("admin.games.genderSort.noTopic")}
            </span>
          </p>
          <p className="mt-1 break-words text-sm text-muted-foreground">
            {t("admin.games.genderSort.wordsCount", {
              count: set.wordCount,
            })}
            {": "}
            {set.words
              .slice(0, 8)
              .map((w) => `${w.article === "EL" ? "el" : "la"} ${w.word}`)
              .join(", ")}
            {set.words.length > 8 && ", …"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (canMove) onMoveTo(parsed);
            }}
          >
            <Input
              type="number"
              min={1}
              max={count}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              aria-label={t("admin.games.genderSort.moveToLabel", {
                n: set.position,
              })}
              className="h-8 w-16"
              disabled={busy || count < 2}
            />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={!canMove || busy}
            >
              {t("admin.games.genderSort.move")}
            </Button>
          </form>
          <Button asChild size="sm" variant="outline" className="gap-1">
            <Link
              to="/juegos/el-o-la/$setId"
              params={{ setId: set.id }}
              target="_blank"
            >
              <Play aria-hidden className="h-3.5 w-3.5" />
              {t("admin.games.genderSort.play")}
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onEdit}
            disabled={busy}
            className="gap-1"
          >
            <Pencil aria-hidden className="h-3.5 w-3.5" />
            {t("admin.games.genderSort.edit")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onDelete}
            className="gap-1 text-destructive hover:text-destructive"
          >
            <Trash2 aria-hidden className="h-3.5 w-3.5" />
            {t("admin.games.genderSort.delete")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
