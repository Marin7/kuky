import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  VocabularyRowEditor,
  type VocabularyFields,
} from "@/components/admin/lessons/VocabularyRowEditor";
import { updatePageVocabulary, type AdminLessonPage } from "@/lib/lessonPages";
import { VOCABULARY_MAX_WORDS, type VocabularyWord } from "@/lib/vocabulary";

interface Props {
  pageId: string;
  /** The page's SAVED draft vocabulary list. */
  words: VocabularyWord[];
  onSaved: (page: AdminLessonPage) => void;
  /** Reports whether any row has unsaved edits. Must be a stable callback. */
  onDirtyChange: (dirty: boolean) => void;
}

const EMPTY: VocabularyFields = { es: "", ro: "", en: "" };

/**
 * The page's vocabulary in the builder (spec 084), at the bottom below the content blocks: one inline
 * row per word, each saved on its own. Every save, move and delete sends the complete SAVED list with
 * just that change (unsaved edits in other rows are never sent) to `PUT …/vocabulary`, which only
 * changes the page's draft.
 */
export function VocabularyEditor({
  pageId,
  words,
  onSaved,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [newRows, setNewRows] = useState<string[]>([]);
  const [dirtyRows, setDirtyRows] = useState<Set<string>>(() => new Set());
  const [busyRow, setBusyRow] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleRowDirty = useCallback((rowId: string, dirty: boolean) => {
    setDirtyRows((current) => {
      if (current.has(rowId) === dirty) return current;
      const next = new Set(current);
      if (dirty) next.add(rowId);
      else next.delete(rowId);
      return next;
    });
  }, []);

  useEffect(() => {
    onDirtyChange(dirtyRows.size > 0);
  }, [dirtyRows, onDirtyChange]);

  const total = words.length + newRows.length;
  const full = total >= VOCABULARY_MAX_WORDS;

  /** Saves `next` as the whole draft list; `rowId` gets the error if it fails. */
  const saveList = async (
    rowId: string,
    next: Array<VocabularyFields & { id?: string }>,
    onSuccess?: () => void,
  ) => {
    setBusyRow(rowId);
    setErrors((e) => {
      const rest = { ...e };
      delete rest[rowId];
      return rest;
    });
    try {
      const page = await updatePageVocabulary(pageId, next);
      onSuccess?.();
      onSaved(page);
    } catch (e) {
      const message = (e as { message?: string })?.message;
      setErrors((current) => ({
        ...current,
        [rowId]: message || t("pageVocabulary.errors.saveFailed"),
      }));
    } finally {
      setBusyRow(null);
    }
  };

  const saveExisting = (id: string, values: VocabularyFields) =>
    saveList(
      id,
      words.map((w) => (w.id === id ? { ...w, ...values } : w)),
    );

  const saveNew = (tempId: string, values: VocabularyFields) =>
    saveList(tempId, [...words, values], () =>
      setNewRows((rows) => rows.filter((r) => r !== tempId)),
    );

  const move = (index: number, delta: -1 | 1) => {
    const next = [...words];
    const [word] = next.splice(index, 1);
    next.splice(index + delta, 0, word);
    void saveList(word.id, next);
  };

  const remove = (id: string) =>
    saveList(
      id,
      words.filter((w) => w.id !== id),
    );

  const addRow = () => {
    if (full) return;
    setNewRows((rows) => [...rows, `new-${crypto.randomUUID()}`]);
  };

  const busy = busyRow !== null;

  return (
    <section aria-labelledby="vocabulary-heading" className="mt-10">
      <h2
        id="vocabulary-heading"
        className="font-display text-2xl font-semibold"
      >
        {t("pageVocabulary.title")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("pageVocabulary.help")}
      </p>

      {total === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          {t("pageVocabulary.empty")}
        </p>
      )}

      <ul className="mt-4 grid gap-3">
        {words.map((word, i) => (
          <VocabularyRowEditor
            // Re-keyed when the saved word changes, so a saved row starts clean.
            key={`${word.id}:${word.es}:${word.ro}:${word.en}`}
            rowId={word.id}
            initial={{ es: word.es, ro: word.ro, en: word.en }}
            isNew={false}
            others={words.filter((w) => w.id !== word.id)}
            canMoveUp={i > 0}
            canMoveDown={i < words.length - 1}
            busy={busy}
            saving={busyRow === word.id}
            error={errors[word.id] ?? null}
            onSave={(values) => void saveExisting(word.id, values)}
            onCancel={() => {}}
            onMoveUp={() => move(i, -1)}
            onMoveDown={() => move(i, 1)}
            onDelete={() => void remove(word.id)}
            onDirtyChange={handleRowDirty}
          />
        ))}
        {newRows.map((tempId) => (
          <VocabularyRowEditor
            key={tempId}
            rowId={tempId}
            initial={EMPTY}
            isNew
            others={words}
            canMoveUp={false}
            canMoveDown={false}
            busy={busy}
            saving={busyRow === tempId}
            error={errors[tempId] ?? null}
            onSave={(values) => void saveNew(tempId, values)}
            onCancel={() =>
              setNewRows((rows) => rows.filter((r) => r !== tempId))
            }
            onMoveUp={() => {}}
            onMoveDown={() => {}}
            onDelete={() => {}}
            onDirtyChange={handleRowDirty}
          />
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={full || busy}
          onClick={addRow}
        >
          <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
          {t("pageVocabulary.add")}
        </Button>
        {full && (
          <span className="text-sm text-muted-foreground">
            {t("pageVocabulary.limit", { max: VOCABULARY_MAX_WORDS })}
          </span>
        )}
      </div>
    </section>
  );
}
