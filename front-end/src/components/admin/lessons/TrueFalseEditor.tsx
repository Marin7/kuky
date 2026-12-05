import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TRUE_FALSE_EXPLANATION_MAX_LENGTH,
  TRUE_FALSE_PROMPT_MAX_LENGTH,
  type TrueFalseContent,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  initial: TrueFalseContent;
  saving: boolean;
  error: string | null;
  onSave: (value: TrueFalseContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits a true/false activity: the statement, whether it is true or false, an explanation. */
export function TrueFalseEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [correct, setCorrect] = useState<boolean | null>(initial.correct);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [problem, setProblem] = useState<string | null>(null);

  const dirty =
    prompt !== initial.prompt ||
    correct !== initial.correct ||
    explanation !== initial.explanation;

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const save = () => {
    if (prompt.trim() === "") {
      setProblem(t("pageBlocks.trueFalsePromptRequired"));
      return;
    }
    if (correct === null) {
      setProblem(t("pageBlocks.trueFalseCorrectRequired"));
      return;
    }
    setProblem(null);
    onSave({ prompt: prompt.trim(), correct, explanation });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="tf-prompt">
          {t("pageBlocks.trueFalsePromptLabel")}
        </Label>
        <Textarea
          id="tf-prompt"
          value={prompt}
          rows={2}
          maxLength={TRUE_FALSE_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: TRUE_FALSE_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label>{t("pageBlocks.trueFalseCorrectLabel")}</Label>
        <RadioGroup
          value={correct === null ? "" : String(correct)}
          onValueChange={(v) => setCorrect(v === "true")}
        >
          {[true, false].map((value) => (
            <div key={String(value)} className="flex items-center gap-2">
              <RadioGroupItem
                value={String(value)}
                id={`tf-correct-${value}`}
              />
              <Label
                htmlFor={`tf-correct-${value}`}
                className="cursor-pointer font-normal"
              >
                {value ? t("pageBlocks.trueLabel") : t("pageBlocks.falseLabel")}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tf-explanation">
          {t("pageBlocks.activityExplanationLabel")}
        </Label>
        <Textarea
          id="tf-explanation"
          value={explanation}
          rows={2}
          maxLength={TRUE_FALSE_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: TRUE_FALSE_EXPLANATION_MAX_LENGTH,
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
