import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FIND_ERRORS_CORRECTION_MAX_LENGTH,
  FIND_ERRORS_EXPLANATION_MAX_LENGTH,
  FIND_ERRORS_MAX_ITEMS,
  FIND_ERRORS_PROMPT_MAX_LENGTH,
  type FindErrorsContent,
  type FindErrorsItemLink,
} from "@/lib/pageBlocks";
import { LinkedBlocksPicker, type LinkableBlock } from "./LinkedBlocksPicker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  activityId: string;
  initial: FindErrorsContent;
  /** Every button, text and image block of the page: the pool the items come from. */
  options: LinkableBlock[];
  saving: boolean;
  error: string | null;
  onSave: (value: FindErrorsContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/**
 * Edits a find-the-errors activity (spec 089): instruction, optional explanation, which existing button,
 * text and image blocks are its items, and for each whether it is an error (with an optional correction).
 * The blocks stay where they are on the page.
 */
export function FindErrorsEditor({
  activityId,
  initial,
  options,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [items, setItems] = useState<FindErrorsItemLink[]>(initial.items);
  const itemsKey = (list: FindErrorsItemLink[]) =>
    list.map((i) => `${i.id}:${i.wrong}:${i.correction}`).join("|");
  const dirty =
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    itemsKey(items) !== itemsKey(initial.items);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const labelOf = (id: string) =>
    options.find((o) => o.id === id)?.label.trim() ||
    t("pageBlocks.linkedDragDropNoLabel");
  const changeItems = (ids: string[]) =>
    setItems((list) =>
      ids.map(
        (id) =>
          list.find((i) => i.id === id) ?? {
            id,
            wrong: false,
            correction: "",
          },
      ),
    );
  const patchItem = (id: string, next: Partial<FindErrorsItemLink>) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...next } : i)));

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="find-errors-prompt">
          {t("pageBlocks.findErrorsPromptLabel")}
        </Label>
        <Textarea
          id="find-errors-prompt"
          value={prompt}
          rows={2}
          maxLength={FIND_ERRORS_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: FIND_ERRORS_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="find-errors-explanation">
          {t("pageBlocks.findErrorsExplanationLabel")}
        </Label>
        <Textarea
          id="find-errors-explanation"
          value={explanation}
          rows={2}
          maxLength={FIND_ERRORS_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: FIND_ERRORS_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("pageBlocks.findErrorsItemsHelp")}
      </p>
      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.findErrorsItemsTitle", {
          count: items.length,
          max: FIND_ERRORS_MAX_ITEMS,
        })}
        emptyText={t("pageBlocks.findErrorsNoItems")}
        availableTitle={t("pageBlocks.findErrorsAvailable")}
        options={options}
        selectedIds={items.map((i) => i.id)}
        max={FIND_ERRORS_MAX_ITEMS}
        onChange={changeItems}
      />

      {items.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">
            {t("pageBlocks.findErrorsMarksTitle")}
          </p>
          <ul className="space-y-2">
            {items.map((item) => {
              const checkId = `find-errors-wrong-${item.id}`;
              return (
                <li
                  key={item.id}
                  className="space-y-2 rounded-md border px-2 py-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm">{labelOf(item.id)}</span>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={checkId}
                        checked={item.wrong}
                        onCheckedChange={(v) =>
                          patchItem(
                            item.id,
                            v === true
                              ? { wrong: true }
                              : { wrong: false, correction: "" },
                          )
                        }
                      />
                      <Label htmlFor={checkId} className="text-sm">
                        {t("pageBlocks.findErrorsIsError")}
                      </Label>
                    </div>
                  </div>
                  {item.wrong && (
                    <Input
                      value={item.correction}
                      maxLength={FIND_ERRORS_CORRECTION_MAX_LENGTH}
                      placeholder={t(
                        "pageBlocks.findErrorsCorrectionPlaceholder",
                      )}
                      aria-label={t("pageBlocks.findErrorsCorrectionLabel", {
                        item: labelOf(item.id),
                      })}
                      onChange={(e) =>
                        patchItem(item.id, { correction: e.target.value })
                      }
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button
          disabled={saving}
          onClick={() => onSave({ prompt, explanation, items })}
        >
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
      </div>
    </div>
  );
}
