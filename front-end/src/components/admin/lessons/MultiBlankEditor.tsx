import { TranslationFields } from "./TranslationFields";
import {
  sameTranslations,
  translationsToSave,
  type Translations,
  type WithTranslations,
} from "@/lib/translations";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import {
  MULTI_BLANK_ANSWER_MAX_LENGTH,
  MULTI_BLANK_EXPLANATION_MAX_LENGTH,
  MULTI_BLANK_MAX_ACCEPTED,
  MULTI_BLANK_MAX_BLANKS,
  MULTI_BLANK_PROMPT_MAX_LENGTH,
  type MultiBlankBlank,
  type MultiBlankContent,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LinkedBlocksPicker, type LinkableBlock } from "./LinkedBlocksPicker";

interface Props {
  /** The activity being edited. */
  activityId: string;
  /** Every text box of the page (top level and inside groups), for the blank links. */
  textInputs: LinkableBlock[];
  initial: MultiBlankContent;
  /** Spec 082: the activity's saved instruction and explanation translations. */
  initialTranslations?: Translations | null;
  saving: boolean;
  error: string | null;
  onSave: (value: WithTranslations<MultiBlankContent>) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

const clean = (answers: string[]) =>
  answers.map((a) => a.trim()).filter((a) => a !== "");

/** Edits a multi-blank activity: the optional instruction, the linked text boxes (the blanks), the answers each accepts, the explanation. */
export function MultiBlankEditor({
  activityId,
  textInputs,
  initial,
  initialTranslations,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [blanks, setBlanks] = useState<MultiBlankBlank[]>(initial.blanks);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [translations, setTranslations] = useState<Translations | undefined>(
    initialTranslations ?? undefined,
  );
  const [problem, setProblem] = useState<string | null>(null);

  const dirty =
    !sameTranslations(translations, initialTranslations) ||
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    JSON.stringify(blanks.map((b) => [b.inputId, clean(b.acceptedAnswers)])) !==
      JSON.stringify(initial.blanks.map((b) => [b.inputId, b.acceptedAnswers]));

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const labelOf = (id: string) =>
    textInputs.find((o) => o.id === id)?.label.trim() ?? "";

  /** Linking/unlinking/reordering keeps the answers of the boxes that stay. */
  const relink = (ids: string[]) =>
    setBlanks(
      ids.map(
        (id) =>
          blanks.find((b) => b.inputId === id) ?? {
            inputId: id,
            acceptedAnswers: [""],
          },
      ),
    );

  const setAnswers = (inputId: string, next: string[]) =>
    setBlanks((list) =>
      list.map((b) =>
        b.inputId === inputId ? { ...b, acceptedAnswers: next } : b,
      ),
    );

  const save = () => {
    if (blanks.length === 0) {
      setProblem(t("pageBlocks.multiBlankNeedBlanks"));
      return;
    }
    if (blanks.some((b) => clean(b.acceptedAnswers).length === 0)) {
      setProblem(t("pageBlocks.multiBlankNeedAnswers"));
      return;
    }
    setProblem(null);
    onSave({
      translations: translationsToSave(translations, { prompt, explanation }),

      prompt: prompt.trim(),
      blanks: blanks.map((b) => ({
        inputId: b.inputId,
        acceptedAnswers: clean(b.acceptedAnswers),
      })),
      explanation,
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="multi-blank-prompt">
          {t("pageBlocks.multiBlankPromptLabel")}
        </Label>
        <Textarea
          id="multi-blank-prompt"
          value={prompt}
          rows={2}
          maxLength={MULTI_BLANK_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.multiBlankPromptHelp")}{" "}
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: MULTI_BLANK_PROMPT_MAX_LENGTH,
          })}
        </p>
        <TranslationFields
          kind="plain"
          field="prompt"
          label={t("pageBlocks.translations.promptField")}
          original={prompt}
          translations={translations}
          onChange={setTranslations}
          maxLength={MULTI_BLANK_PROMPT_MAX_LENGTH}
        />
      </div>
      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.multiBlankInputsLabel")}
        emptyText={t("pageBlocks.multiBlankInputsEmpty")}
        availableTitle={t("pageBlocks.multiBlankInputsAvailable")}
        options={textInputs}
        selectedIds={blanks.map((b) => b.inputId)}
        max={MULTI_BLANK_MAX_BLANKS}
        onChange={relink}
      />
      {blanks.map((blank, n) => (
        <div key={blank.inputId} className="space-y-1.5">
          <Label>
            {t("pageBlocks.multiBlankGapLabel", {
              n: n + 1,
              name: labelOf(blank.inputId)
                ? ` («${labelOf(blank.inputId)}»)`
                : "",
            })}
          </Label>
          <div className="space-y-2">
            {blank.acceptedAnswers.map((answer, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={answer}
                  maxLength={MULTI_BLANK_ANSWER_MAX_LENGTH}
                  aria-label={t("pageBlocks.multiBlankAnswerAria", {
                    gap: n + 1,
                    n: i + 1,
                  })}
                  onChange={(e) =>
                    setAnswers(
                      blank.inputId,
                      blank.acceptedAnswers.map((a, j) =>
                        j === i ? e.target.value : a,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("pageBlocks.multiBlankRemoveAnswer", {
                    gap: n + 1,
                    n: i + 1,
                  })}
                  disabled={blank.acceptedAnswers.length === 1 && answer === ""}
                  onClick={() =>
                    setAnswers(
                      blank.inputId,
                      blank.acceptedAnswers.length === 1
                        ? [""]
                        : blank.acceptedAnswers.filter((_, j) => j !== i),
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
            disabled={blank.acceptedAnswers.length >= MULTI_BLANK_MAX_ACCEPTED}
            onClick={() =>
              setAnswers(blank.inputId, [...blank.acceptedAnswers, ""])
            }
          >
            <Plus className="mr-1 h-3 w-3" />
            {t("pageBlocks.fillAnswerAddAnswer")}
          </Button>
        </div>
      ))}
      <div className="space-y-1.5">
        <Label htmlFor="multi-blank-explanation">
          {t("pageBlocks.activityExplanationLabel")}
        </Label>
        <Textarea
          id="multi-blank-explanation"
          value={explanation}
          rows={2}
          maxLength={MULTI_BLANK_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: MULTI_BLANK_EXPLANATION_MAX_LENGTH,
          })}
        </p>
        <TranslationFields
          kind="multiline"
          field="explanation"
          label={t("pageBlocks.translations.explanationField")}
          original={explanation}
          translations={translations}
          onChange={setTranslations}
          maxLength={MULTI_BLANK_EXPLANATION_MAX_LENGTH}
        />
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
