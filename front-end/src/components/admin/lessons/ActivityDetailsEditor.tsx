import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ACTIVITY_EXPLANATION_MAX_LENGTH,
  ACTIVITY_PROMPT_MAX_LENGTH,
  type ActivityContent,
} from "@/lib/pageBlocks";
import {
  ActivityAnswersPicker,
  type ActivityAnswerOption,
} from "./ActivityAnswersPicker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  activityId: string;
  initial: ActivityContent;
  /** Every button of the page, to pick the answers from. */
  /** Every button and image of the page (spec 088): the pool answers are linked from. */
  options: ActivityAnswerOption[];
  saving: boolean;
  error: string | null;
  onSave: (value: ActivityContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits an activity: question, optional explanation and which existing buttons or images are its answers. */
export function ActivityDetailsEditor({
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
  const [answerIds, setAnswerIds] = useState(initial.answerIds);
  const [correct, setCorrect] = useState(initial.correctButtonId);
  const [soundOnCorrect, setSoundOnCorrect] = useState(
    initial.soundOnCorrect ?? false,
  );

  const dirty =
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    soundOnCorrect !== (initial.soundOnCorrect ?? false) ||
    correct !== initial.correctButtonId ||
    answerIds.join(",") !== initial.answerIds.join(",");

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="activity-prompt">
          {t("pageBlocks.activityPromptLabel")}
        </Label>
        <Textarea
          id="activity-prompt"
          value={prompt}
          rows={2}
          maxLength={ACTIVITY_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: ACTIVITY_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="activity-explanation">
          {t("pageBlocks.activityExplanationLabel")}
        </Label>
        <Textarea
          id="activity-explanation"
          value={explanation}
          rows={2}
          maxLength={ACTIVITY_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: ACTIVITY_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>
      <div className="space-y-1">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="h-4 w-4 accent-primary"
            checked={soundOnCorrect}
            onChange={(e) => setSoundOnCorrect(e.target.checked)}
          />
          {t("pageBlocks.activitySoundOnCorrect")}
        </label>
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activitySoundOnCorrectHelp")}
        </p>
      </div>
      <ActivityAnswersPicker
        activityId={activityId}
        options={options}
        answerIds={answerIds}
        correctButtonId={correct}
        onChange={(next) => {
          setAnswerIds(next.answerIds);
          setCorrect(next.correctButtonId);
        }}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button
          disabled={saving}
          onClick={() =>
            onSave({
              prompt,
              explanation,
              answerIds,
              correctButtonId: correct,
              ...(soundOnCorrect && { soundOnCorrect }),
            })
          }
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
