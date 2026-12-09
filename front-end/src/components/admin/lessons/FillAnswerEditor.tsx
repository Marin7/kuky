import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import {
  FILL_ANSWER_ANSWER_MAX_LENGTH,
  FILL_ANSWER_EXPLANATION_MAX_LENGTH,
  FILL_ANSWER_MAX_ANSWERS,
  FILL_ANSWER_PROMPT_MAX_LENGTH,
  type FillAnswerContent,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LinkedBlocksPicker, type LinkableBlock } from "./LinkedBlocksPicker";

interface Props {
  /** The activity being edited. */
  activityId: string;
  /** Every text box of the page (top level and inside groups), for the answer-box link. */
  textInputs: LinkableBlock[];
  initial: FillAnswerContent;
  saving: boolean;
  error: string | null;
  onSave: (value: FillAnswerContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits a fill-in activity: the question (with an optional `___`), accepted answers, explanation. */
export function FillAnswerEditor({
  activityId,
  textInputs,
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [answers, setAnswers] = useState<string[]>(
    initial.answers.length > 0 ? initial.answers : [""],
  );
  const [explanation, setExplanation] = useState(initial.explanation);
  const [inputId, setInputId] = useState<string | null>(initial.inputId);
  const [problem, setProblem] = useState<string | null>(null);

  const cleaned = answers.map((a) => a.trim()).filter((a) => a !== "");
  const dirty =
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    inputId !== initial.inputId ||
    JSON.stringify(cleaned) !== JSON.stringify(initial.answers);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const save = () => {
    if (cleaned.length === 0) {
      setProblem(t("pageBlocks.fillAnswerAnswersRequired"));
      return;
    }
    setProblem(null);
    onSave({ prompt: prompt.trim(), inputId, answers: cleaned, explanation });
  };

  const setAnswer = (i: number, value: string) =>
    setAnswers((list) => list.map((a, j) => (j === i ? value : a)));

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="fill-prompt">
          {t("pageBlocks.fillAnswerPromptLabel")}
        </Label>
        <Textarea
          id="fill-prompt"
          value={prompt}
          rows={2}
          maxLength={FILL_ANSWER_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.fillAnswerPromptHelp")}{" "}
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: FILL_ANSWER_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>
      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.fillAnswerInputLabel")}
        emptyText={t("pageBlocks.fillAnswerInputEmpty")}
        availableTitle={t("pageBlocks.fillAnswerInputAvailable")}
        options={textInputs}
        selectedIds={inputId ? [inputId] : []}
        max={1}
        onChange={(next) => setInputId(next[0] ?? null)}
      />
      <div className="space-y-1.5">
        <Label>{t("pageBlocks.fillAnswerAnswersLabel")}</Label>
        <div className="space-y-2">
          {answers.map((answer, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                value={answer}
                maxLength={FILL_ANSWER_ANSWER_MAX_LENGTH}
                aria-label={t("pageBlocks.fillAnswerAnswerAria", { n: i + 1 })}
                onChange={(e) => setAnswer(i, e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("pageBlocks.fillAnswerRemoveAnswer", {
                  n: i + 1,
                })}
                disabled={answers.length === 1 && answer === ""}
                onClick={() =>
                  setAnswers((list) =>
                    list.length === 1 ? [""] : list.filter((_, j) => j !== i),
                  )
                }
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={answers.length >= FILL_ANSWER_MAX_ANSWERS}
          onClick={() => setAnswers((list) => [...list, ""])}
        >
          <Plus className="mr-1 h-3 w-3" />
          {t("pageBlocks.fillAnswerAddAnswer")}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.fillAnswerAnswersHelp")}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fill-explanation">
          {t("pageBlocks.activityExplanationLabel")}
        </Label>
        <Textarea
          id="fill-explanation"
          value={explanation}
          rows={2}
          maxLength={FILL_ANSWER_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: FILL_ANSWER_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>
      {(problem ?? error) && (
        <p className="text-sm text-destructive">{problem ?? error}</p>
      )}
      <div className="flex gap-2">
        <Button disabled={saving} onClick={save}>
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
      </div>
    </div>
  );
}
