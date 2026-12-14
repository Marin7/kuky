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
  adminCreateLetterWheel,
  adminDeleteLetterWheel,
  adminGetLetterWheel,
  adminListLetterWheels,
  adminMoveLetterWheel,
  adminUpdateLetterWheel,
  type AdminLetterWheel,
  type ApiError,
  type LetterWheelInput,
} from "@/lib/letterWheel";
import { LetterWheelForm } from "./LetterWheelForm";

/** The teacher's list of "La rueda de letras" wheels: create, edit, reorder, delete, try. */
export function LetterWheelAdmin() {
  const { t } = useTranslation();
  const [wheels, setWheels] = useState<AdminLetterWheel[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<{
    wheel: AdminLetterWheel | null;
    key: number;
  } | null>(null);
  const [toDelete, setToDelete] = useState<AdminLetterWheel | null>(null);
  const [busy, setBusy] = useState(false);

  const errorMessage = useCallback(
    (e: unknown) => {
      const err = e as Partial<ApiError> | undefined;
      if (err?.error === "LETTER_WHEEL_NOT_FOUND")
        return t("admin.games.letterWheel.errors.notFound");
      if (err?.error === "VALIDATION_ERROR")
        return err.message || t("admin.games.letterWheel.errors.validation");
      return t("admin.games.letterWheel.errors.action");
    },
    [t],
  );

  const load = useCallback(() => {
    adminListLetterWheels()
      .then((list) => {
        setWheels(list);
        setError(null);
      })
      .catch(() => setError(t("admin.games.letterWheel.errors.load")));
  }, [t]);

  useEffect(load, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (Array.isArray(result)) setWheels(result as AdminLetterWheel[]);
      else load();
    } catch (e) {
      setError(errorMessage(e));
      load();
    } finally {
      setBusy(false);
    }
  };

  const openEdit = async (w: AdminLetterWheel) => {
    setBusy(true);
    try {
      const fresh = await adminGetLetterWheel(w.id);
      setForm({ wheel: fresh, key: Date.now() });
    } catch (e) {
      setError(errorMessage(e));
      load();
    } finally {
      setBusy(false);
    }
  };

  const save = async (input: LetterWheelInput): Promise<string | null> => {
    try {
      if (form?.wheel) await adminUpdateLetterWheel(form.wheel.id, input);
      else await adminCreateLetterWheel(input);
      setForm(null);
      load();
      return null;
    } catch (e) {
      if ((e as ApiError)?.error === "LETTER_WHEEL_NOT_FOUND") {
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
            {t("admin.games.letterWheel.title")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("admin.games.letterWheel.description")}
          </p>
        </div>
        <Button
          onClick={() => setForm({ wheel: null, key: Date.now() })}
          className="gap-2"
        >
          <Plus aria-hidden className="h-4 w-4" />
          {t("admin.games.letterWheel.add")}
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {wheels && wheels.length === 0 && (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          {t("admin.games.letterWheel.empty")}
        </p>
      )}

      {wheels && wheels.length > 0 && (
        <ol className="flex flex-col gap-2">
          {wheels.map((w, i) => (
            <li key={w.id}>
              <WheelRow
                wheel={w}
                count={wheels.length}
                busy={busy}
                onUp={
                  i > 0
                    ? () =>
                        run(() => adminMoveLetterWheel(w.id, w.position - 1))
                    : undefined
                }
                onDown={
                  i < wheels.length - 1
                    ? () =>
                        run(() => adminMoveLetterWheel(w.id, w.position + 1))
                    : undefined
                }
                onMoveTo={(position) =>
                  run(() => adminMoveLetterWheel(w.id, position))
                }
                onEdit={() => void openEdit(w)}
                onDelete={() => setToDelete(w)}
              />
            </li>
          ))}
        </ol>
      )}

      {form && (
        <LetterWheelForm
          key={form.key}
          wheel={form.wheel}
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
              {t("admin.games.letterWheel.deleteTitle", {
                n: toDelete?.position ?? "",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.games.letterWheel.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t("admin.games.letterWheel.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const target = toDelete;
                setToDelete(null);
                if (target) void run(() => adminDeleteLetterWheel(target.id));
              }}
            >
              {t("admin.games.letterWheel.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

interface RowProps {
  wheel: AdminLetterWheel;
  count: number;
  busy: boolean;
  onUp?: () => void;
  onDown?: () => void;
  onMoveTo: (position: number) => void;
  onEdit: () => void;
  onDelete: () => void;
}

function WheelRow({
  wheel,
  count,
  busy,
  onUp,
  onDown,
  onMoveTo,
  onEdit,
  onDelete,
}: RowProps) {
  const { t } = useTranslation();
  const [target, setTarget] = useState(String(wheel.position));

  useEffect(() => setTarget(String(wheel.position)), [wheel.position]);

  const parsed = Number.parseInt(target, 10);
  const canMove =
    Number.isFinite(parsed) && parsed !== wheel.position && count > 1;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex shrink-0 items-center gap-1 sm:flex-col">
          <span className="w-10 text-center font-display text-lg font-semibold text-muted-foreground">
            {wheel.position}
          </span>
          <div className="flex gap-1 sm:flex-col">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              disabled={!onUp || busy}
              onClick={onUp}
              aria-label={t("admin.games.letterWheel.moveUp")}
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              disabled={!onDown || busy}
              onClick={onDown}
              aria-label={t("admin.games.letterWheel.moveDown")}
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold">
            {t("admin.games.letterWheel.wheelN", { n: wheel.position })}
            <span className="font-normal text-muted-foreground">
              {" · "}
              {wheel.topic || t("admin.games.letterWheel.noTopic")}
            </span>
          </p>
          <p className="mt-1 break-words text-sm text-muted-foreground">
            {t("admin.games.letterWheel.lettersCount", {
              count: wheel.letterCount,
            })}
            {": "}
            <span className="font-mono tracking-wider">
              {wheel.letters.map((l) => l.letter).join(" ")}
            </span>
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
              aria-label={t("admin.games.letterWheel.moveToLabel", {
                n: wheel.position,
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
              {t("admin.games.letterWheel.move")}
            </Button>
          </form>
          <Button asChild size="sm" variant="outline" className="gap-1">
            <Link
              to="/juegos/rueda-de-letras/$wheelId"
              params={{ wheelId: wheel.id }}
              target="_blank"
            >
              <Play aria-hidden className="h-3.5 w-3.5" />
              {t("admin.games.letterWheel.play")}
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
            {t("admin.games.letterWheel.edit")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onDelete}
            className="gap-1 text-destructive hover:text-destructive"
          >
            <Trash2 aria-hidden className="h-3.5 w-3.5" />
            {t("admin.games.letterWheel.delete")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
