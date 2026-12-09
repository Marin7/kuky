import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";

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
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  VOCABULARY_TEXT_MAX,
  validateVocabularyWord,
  type VocabularyWord,
} from "@/lib/vocabulary";

export type VocabularyFields = Pick<VocabularyWord, "es" | "ro" | "en">;

const FIELDS = ["es", "ro", "en"] as const;

interface Props {
  /** Row id: the saved word's id, or a temporary id for a new row. */
  rowId: string;
  /** The saved values (empty for a new row). */
  initial: VocabularyFields;
  isNew: boolean;
  /** The page's other saved words, for the duplicate check. */
  others: VocabularyFields[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** A save/delete/move of the list is running: every action waits. */
  busy: boolean;
  saving: boolean;
  /** The server's message for this row's last failed action. */
  error: string | null;
  onSave: (values: VocabularyFields) => void;
  onCancel: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onDirtyChange: (rowId: string, dirty: boolean) => void;
}

/**
 * One inline row of the page's vocabulary editor (spec 084): Spanish, Romanian and English fields,
 * saved on their own with **Guardar**. The row reports whether it has unsaved edits, so the builder's
 * leave-page guard and Publicar blocking cover it.
 */
export function VocabularyRowEditor({
  rowId,
  initial,
  isNew,
  others,
  canMoveUp,
  canMoveDown,
  busy,
  saving,
  error,
  onSave,
  onCancel,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [values, setValues] = useState<VocabularyFields>(initial);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dirty = FIELDS.some((f) => values[f] !== initial[f]);
  useEffect(() => {
    onDirtyChange(rowId, dirty);
  }, [rowId, dirty, onDirtyChange]);
  // A row that goes away (saved and re-keyed, cancelled, deleted) is no longer dirty.
  useEffect(() => () => onDirtyChange(rowId, false), [rowId, onDirtyChange]);

  const problem = validateVocabularyWord(values, others);
  // Show "missing" problems only once the teacher has started typing.
  const showProblem = problem !== null && dirty;

  return (
    <li className="rounded-lg border bg-card p-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {FIELDS.map((field) => (
          <label key={field} className="grid gap-1 text-sm">
            <span className="flex items-baseline justify-between gap-2 font-medium">
              {t(`pageVocabulary.${field}`)}
              <span className="text-xs font-normal text-muted-foreground">
                {values[field].length}/{VOCABULARY_TEXT_MAX}
              </span>
            </span>
            <Input
              value={values[field]}
              maxLength={VOCABULARY_TEXT_MAX}
              lang={field}
              onChange={(e) =>
                setValues((v) => ({ ...v, [field]: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && dirty && !problem && !busy) {
                  e.preventDefault();
                  onSave(values);
                }
              }}
            />
          </label>
        ))}
      </div>

      {showProblem && (
        <p className="mt-2 text-sm text-muted-foreground">
          {t(`pageVocabulary.errors.${problem}`)}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!dirty || problem !== null || busy}
          onClick={() => onSave(values)}
        >
          {saving ? t("pageVocabulary.saving") : t("pageVocabulary.save")}
        </Button>
        {(dirty || isNew) && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setValues(initial);
              onCancel();
            }}
          >
            {t("pageVocabulary.cancel")}
          </Button>
        )}
        {!isNew && (
          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={t("pageVocabulary.moveUp", { word: initial.es })}
              title={t("pageVocabulary.moveUp", { word: initial.es })}
              disabled={!canMoveUp || busy}
              onClick={onMoveUp}
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={t("pageVocabulary.moveDown", { word: initial.es })}
              title={t("pageVocabulary.moveDown", { word: initial.es })}
              disabled={!canMoveDown || busy}
              onClick={onMoveDown}
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={t("pageVocabulary.delete", { word: initial.es })}
              title={t("pageVocabulary.delete", { word: initial.es })}
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("pageVocabulary.deleteTitle", { word: initial.es })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("pageVocabulary.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("pageVocabulary.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              onClick={onDelete}
            >
              {t("pageVocabulary.deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
