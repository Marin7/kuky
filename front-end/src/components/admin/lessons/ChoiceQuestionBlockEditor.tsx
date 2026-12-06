import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import {
  CHOICE_EXPLANATION_MAX_LENGTH,
  CHOICE_MAX_OPTIONS,
  CHOICE_MIN_OPTIONS,
  CHOICE_OPTION_MAX_LENGTH,
  CHOICE_PROMPT_MAX_LENGTH,
  choiceChecker,
  type ChoiceQuestionContent,
} from "@/lib/pageBlocks";
import { ChoiceQuestionBlockView } from "@/components/lessons/ChoiceQuestionBlockView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  initial: ChoiceQuestionContent;
  saving: boolean;
  error: string | null;
  onSave: (value: ChoiceQuestionContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits a choice question: prompt, 2–4 options, the correct one and an optional explanation. */
export function ChoiceQuestionBlockEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [options, setOptions] = useState(initial.options);
  const [correctIndex, setCorrectIndex] = useState(initial.correctIndex);
  const [explanation, setExplanation] = useState(initial.explanation ?? "");

  const draft: ChoiceQuestionContent = useMemo(
    () => ({ prompt, options, correctIndex, explanation }),
    [prompt, options, correctIndex, explanation],
  );

  const dirty =
    prompt !== initial.prompt ||
    correctIndex !== initial.correctIndex ||
    explanation !== (initial.explanation ?? "") ||
    options.length !== initial.options.length ||
    options.some((o, i) => o !== initial.options[i]);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const trimmed = options.map((o) => o.trim().toLowerCase());
  const hasDuplicates =
    trimmed.some((o) => o !== "") && new Set(trimmed).size !== trimmed.length;
  const valid =
    prompt.trim() !== "" &&
    options.every((o) => o.trim() !== "") &&
    !hasDuplicates;

  const setOption = (i: number, value: string) =>
    setOptions(options.map((o, j) => (j === i ? value : o)));

  const addOption = () => setOptions([...options, ""]);

  const removeOption = (i: number) => {
    setOptions(options.filter((_, j) => j !== i));
    // Keep the mark on the same option; if the marked one is removed it moves to the first.
    setCorrectIndex(
      i === correctIndex
        ? 0
        : i < correctIndex
          ? correctIndex - 1
          : correctIndex,
    );
  };

  // The preview restarts whenever the draft changes, so it never shows a stale answer state.
  const previewKey = JSON.stringify(draft);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="choice-prompt">
          {t("pageBlocks.choicePromptLabel")}
        </Label>
        <Textarea
          id="choice-prompt"
          value={prompt}
          rows={2}
          maxLength={CHOICE_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: CHOICE_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">
          {t("pageBlocks.choiceOptionsLabel")}
        </legend>
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.choiceOptionsHelp", {
            min: CHOICE_MIN_OPTIONS,
            max: CHOICE_MAX_OPTIONS,
          })}
        </p>
        {options.map((option, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="radio"
              name="choice-correct"
              checked={correctIndex === i}
              onChange={() => setCorrectIndex(i)}
              aria-label={t("pageBlocks.choiceCorrectLabel", { n: i + 1 })}
              className="h-4 w-4 shrink-0 accent-primary"
            />
            <Input
              value={option}
              maxLength={CHOICE_OPTION_MAX_LENGTH}
              aria-label={t("pageBlocks.choiceOptionLabel", { n: i + 1 })}
              onChange={(e) => setOption(i, e.target.value)}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={options.length <= CHOICE_MIN_OPTIONS}
              aria-label={t("pageBlocks.choiceRemoveOption", { n: i + 1 })}
              onClick={() => removeOption(i)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={options.length >= CHOICE_MAX_OPTIONS}
          onClick={addOption}
        >
          <Plus className="mr-1 h-3 w-3" />
          {t("pageBlocks.choiceAddOption")}
        </Button>
        {hasDuplicates && (
          <p className="text-sm text-destructive">
            {t("pageBlocks.choiceDuplicateOptions")}
          </p>
        )}
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="choice-explanation">
          {t("pageBlocks.choiceExplanationLabel")}
        </Label>
        <Textarea
          id="choice-explanation"
          value={explanation}
          rows={2}
          maxLength={CHOICE_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.choiceExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: CHOICE_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium">{t("pageBlocks.choicePreview")}</p>
        <div className="rounded-md border border-dashed px-4">
          <ChoiceQuestionBlockView
            key={previewKey}
            content={draft}
            check={choiceChecker("preview", draft)}
          />
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button disabled={saving || !valid} onClick={() => onSave(draft)}>
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
      </div>
    </div>
  );
}
