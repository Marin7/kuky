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
  adminCreateGuessWord,
  adminDeleteGuessWord,
  adminListGuessWords,
  adminMoveGuessWord,
  adminUpdateGuessWord,
  type AdminGuessWord,
  type ApiError,
  type GuessWordInput,
} from "@/lib/guessWord";
import { GuessWordForm } from "./GuessWordForm";

/** The teacher's list of "Adivina la palabra" words: create, edit, reorder, delete, try. */
export function GuessWordAdmin() {
  const { t } = useTranslation();
  const [words, setWords] = useState<AdminGuessWord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<{
    word: AdminGuessWord | null;
    key: number;
  } | null>(null);
  const [toDelete, setToDelete] = useState<AdminGuessWord | null>(null);
  const [busy, setBusy] = useState(false);

  const errorMessage = useCallback(
    (e: unknown) => {
      const err = e as Partial<ApiError> | undefined;
      if (err?.error === "DUPLICATE_GUESS_WORD")
        return t("admin.games.errors.duplicate");
      if (err?.error === "GUESS_WORD_NOT_FOUND")
        return t("admin.games.errors.notFound");
      if (err?.error === "VALIDATION_ERROR")
        return err.message || t("admin.games.errors.validation");
      return t("admin.games.errors.action");
    },
    [t],
  );

  const load = useCallback(() => {
    adminListGuessWords()
      .then((list) => {
        setWords(list);
        setError(null);
      })
      .catch(() => setError(t("admin.games.errors.load")));
  }, [t]);

  useEffect(load, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (Array.isArray(result)) setWords(result as AdminGuessWord[]);
      else load();
    } catch (e) {
      setError(errorMessage(e));
      load();
    } finally {
      setBusy(false);
    }
  };

  const save = async (input: GuessWordInput): Promise<string | null> => {
    try {
      if (form?.word) await adminUpdateGuessWord(form.word.id, input);
      else await adminCreateGuessWord(input);
      setForm(null);
      load();
      return null;
    } catch (e) {
      if ((e as ApiError)?.error === "GUESS_WORD_NOT_FOUND") {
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
            {t("admin.games.title")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("admin.games.description")}
          </p>
        </div>
        <Button
          onClick={() => setForm({ word: null, key: Date.now() })}
          className="gap-2"
        >
          <Plus aria-hidden className="h-4 w-4" />
          {t("admin.games.add")}
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {words && words.length === 0 && (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
          {t("admin.games.empty")}
        </p>
      )}

      {words && words.length > 0 && (
        <ol className="flex flex-col gap-2">
          {words.map((w, i) => (
            <li key={w.id}>
              <WordRow
                word={w}
                count={words.length}
                busy={busy}
                onUp={
                  i > 0
                    ? () => run(() => adminMoveGuessWord(w.id, w.position - 1))
                    : undefined
                }
                onDown={
                  i < words.length - 1
                    ? () => run(() => adminMoveGuessWord(w.id, w.position + 1))
                    : undefined
                }
                onMoveTo={(position) =>
                  run(() => adminMoveGuessWord(w.id, position))
                }
                onEdit={() => setForm({ word: w, key: Date.now() })}
                onDelete={() => setToDelete(w)}
              />
            </li>
          ))}
        </ol>
      )}

      {form && (
        <GuessWordForm
          key={form.key}
          word={form.word}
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
              {t("admin.games.deleteTitle", { word: toDelete?.word ?? "" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.games.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.games.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const target = toDelete;
                setToDelete(null);
                if (target) void run(() => adminDeleteGuessWord(target.id));
              }}
            >
              {t("admin.games.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

interface RowProps {
  word: AdminGuessWord;
  count: number;
  busy: boolean;
  onUp?: () => void;
  onDown?: () => void;
  onMoveTo: (position: number) => void;
  onEdit: () => void;
  onDelete: () => void;
}

function WordRow({
  word,
  count,
  busy,
  onUp,
  onDown,
  onMoveTo,
  onEdit,
  onDelete,
}: RowProps) {
  const { t } = useTranslation();
  const [target, setTarget] = useState(String(word.position));

  useEffect(() => setTarget(String(word.position)), [word.position]);

  const parsed = Number.parseInt(target, 10);
  const canMove =
    Number.isFinite(parsed) && parsed !== word.position && count > 1;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
        <div className="flex shrink-0 items-center gap-1 sm:flex-col">
          <span className="w-10 text-center font-display text-lg font-semibold text-muted-foreground">
            {word.position}
          </span>
          <div className="flex gap-1 sm:flex-col">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              disabled={!onUp || busy}
              onClick={onUp}
              aria-label={t("admin.games.moveUp")}
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              disabled={!onDown || busy}
              onClick={onDown}
              aria-label={t("admin.games.moveDown")}
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold tracking-wide">
            {word.word}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              · {t("admin.games.lettersCount", { count: word.letterCount })}
            </span>
          </p>
          <p className="mt-1 break-words text-sm text-muted-foreground">
            {word.description}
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
              aria-label={t("admin.games.moveToLabel", { word: word.word })}
              className="h-8 w-16"
              disabled={busy || count < 2}
            />
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={!canMove || busy}
            >
              {t("admin.games.move")}
            </Button>
          </form>
          <Button asChild size="sm" variant="outline" className="gap-1">
            <Link
              to="/juegos/adivina-la-palabra/$wordId"
              params={{ wordId: word.id }}
              target="_blank"
            >
              <Play aria-hidden className="h-3.5 w-3.5" />
              {t("admin.games.play")}
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onEdit}
            className="gap-1"
          >
            <Pencil aria-hidden className="h-3.5 w-3.5" />
            {t("admin.games.edit")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onDelete}
            className="gap-1 text-destructive hover:text-destructive"
          >
            <Trash2 aria-hidden className="h-3.5 w-3.5" />
            {t("admin.games.delete")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
