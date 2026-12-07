import { TranslationFields } from "./TranslationFields";
import {
  sameTranslations,
  translationsToSave,
  type Translations,
  type WithTranslations,
} from "@/lib/translations";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ACTIVITY_EXPLANATION_MAX_LENGTH,
  ACTIVITY_PROMPT_MAX_LENGTH,
  type ActivityContent,
} from "@/lib/pageBlocks";
import {
  ActivityAnswersPicker,
  type PageButtonOption,
} from "./ActivityAnswersPicker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  activityId: string;
  initial: ActivityContent;
  /** Spec 082: the activity's saved instruction and explanation translations. */
  initialTranslations?: Translations | null;
  /** Every button of the page, to pick the answers from. */
  buttons: PageButtonOption[];
  saving: boolean;
  error: string | null;
  onSave: (value: WithTranslations<ActivityContent>) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits an activity: question, optional explanation and which existing buttons are its answers. */
export function ActivityDetailsEditor({
  activityId,
  initial,
  initialTranslations,
  buttons,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [translations, setTranslations] = useState<Translations | undefined>(
    initialTranslations ?? undefined,
  );
  const [answerIds, setAnswerIds] = useState(initial.answerIds);
  const [correct, setCorrect] = useState(initial.correctButtonId);

  const dirty =
    !sameTranslations(translations, initialTranslations) ||
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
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
        <TranslationFields
          kind="plain"
          field="prompt"
          label={t("pageBlocks.translations.promptField")}
          original={prompt}
          translations={translations}
          onChange={setTranslations}
          maxLength={ACTIVITY_PROMPT_MAX_LENGTH}
        />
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
        <TranslationFields
          kind="multiline"
          field="explanation"
          label={t("pageBlocks.translations.explanationField")}
          original={explanation}
          translations={translations}
          onChange={setTranslations}
          maxLength={ACTIVITY_EXPLANATION_MAX_LENGTH}
        />
      </div>
      <ActivityAnswersPicker
        activityId={activityId}
        buttons={buttons}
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
              translations: translationsToSave(translations, {
                prompt,
                explanation,
              }),

              prompt,
              explanation,
              answerIds,
              correctButtonId: correct,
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
