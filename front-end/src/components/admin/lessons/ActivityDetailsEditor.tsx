import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ACTIVITY_EXPLANATION_MAX_LENGTH,
  ACTIVITY_PROMPT_MAX_LENGTH,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  initial: { prompt: string; explanation: string };
  saving: boolean;
  error: string | null;
  onSave: (value: { prompt: string; explanation: string }) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits an activity's question and optional explanation (the answers are its buttons). */
export function ActivityDetailsEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [explanation, setExplanation] = useState(initial.explanation);

  const dirty =
    prompt !== initial.prompt || explanation !== initial.explanation;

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
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button
          disabled={saving}
          onClick={() => onSave({ prompt, explanation })}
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
