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
  MATCHING_EXPLANATION_MAX_LENGTH,
  MATCHING_MAX_ITEMS,
  MATCHING_PROMPT_MAX_LENGTH,
  type MatchingContent,
  type MatchingPair,
} from "@/lib/pageBlocks";
import { LinkedBlocksPicker, type LinkableBlock } from "./LinkedBlocksPicker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NO_PAIR = "__none__";

interface Props {
  activityId: string;
  initial: MatchingContent;
  /** Spec 082: the activity's saved instruction and explanation translations. */
  initialTranslations?: Translations | null;
  /** Every button, text and image block of the page: the pool both sides come from. */
  options: LinkableBlock[];
  saving: boolean;
  error: string | null;
  onSave: (value: WithTranslations<MatchingContent>) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

const pairsKey = (pairs: MatchingPair[]) =>
  pairs.map((p) => `${p.leftId}:${p.rightId}`).join(",");

/**
 * Edits a matching activity (spec 077): instruction, optional explanation, which existing blocks are
 * the left and right items (a side may mix buttons, text and images; extra right items are
 * distractors) and each left item's correct right item (one-to-one). Unlinking an item also removes
 * its pair.
 */
export function MatchingEditor({
  activityId,
  initial,
  initialTranslations,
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
  const [translations, setTranslations] = useState<Translations | undefined>(
    initialTranslations ?? undefined,
  );
  const [leftIds, setLeftIds] = useState(initial.leftIds);
  const [rightIds, setRightIds] = useState(initial.rightIds);
  const [pairs, setPairs] = useState(initial.pairs);

  const dirty =
    !sameTranslations(translations, initialTranslations) ||
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    leftIds.join(",") !== initial.leftIds.join(",") ||
    rightIds.join(",") !== initial.rightIds.join(",") ||
    pairsKey(pairs) !== pairsKey(initial.pairs);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const labelOf = new Map(options.map((o) => [o.id, o.label]));
  const nameOf = (id: string) =>
    (labelOf.get(id) ?? "").trim() !== ""
      ? (labelOf.get(id) as string)
      : t("pageBlocks.linkedDragDropNoLabel");

  const changeLeft = (next: string[]) => {
    setLeftIds(next);
    setPairs((all) => all.filter((p) => next.includes(p.leftId)));
  };
  const changeRight = (next: string[]) => {
    setRightIds(next);
    setPairs((all) => all.filter((p) => next.includes(p.rightId)));
  };
  const setPair = (leftId: string, rightId: string) => {
    setPairs((all) => {
      // Strictly one-to-one: choosing a right item frees it from any other left item.
      const rest = all.filter(
        (p) => p.leftId !== leftId && (rightId === "" || p.rightId !== rightId),
      );
      return rightId === "" ? rest : [...rest, { leftId, rightId }];
    });
  };
  const rightOf = (leftId: string) =>
    pairs.find((p) => p.leftId === leftId)?.rightId ?? "";

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="matching-prompt">
          {t("pageBlocks.matchingPromptLabel")}
        </Label>
        <Textarea
          id="matching-prompt"
          value={prompt}
          rows={2}
          maxLength={MATCHING_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: MATCHING_PROMPT_MAX_LENGTH,
          })}
        </p>
        <TranslationFields
          kind="plain"
          field="prompt"
          label={t("pageBlocks.translations.promptField")}
          original={prompt}
          translations={translations}
          onChange={setTranslations}
          maxLength={MATCHING_PROMPT_MAX_LENGTH}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="matching-explanation">
          {t("pageBlocks.matchingExplanationLabel")}
        </Label>
        <Textarea
          id="matching-explanation"
          value={explanation}
          rows={2}
          maxLength={MATCHING_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: MATCHING_EXPLANATION_MAX_LENGTH,
          })}
        </p>
        <TranslationFields
          kind="multiline"
          field="explanation"
          label={t("pageBlocks.translations.explanationField")}
          original={explanation}
          translations={translations}
          onChange={setTranslations}
          maxLength={MATCHING_EXPLANATION_MAX_LENGTH}
        />
      </div>

      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.matchingLeftTitle", {
          count: leftIds.length,
          max: MATCHING_MAX_ITEMS,
        })}
        emptyText={t("pageBlocks.matchingNoLeft")}
        availableTitle={t("pageBlocks.matchingAvailableLeft")}
        options={options.filter((o) => !rightIds.includes(o.id))}
        selectedIds={leftIds}
        max={MATCHING_MAX_ITEMS}
        onChange={changeLeft}
      />
      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.matchingRightTitle", {
          count: rightIds.length,
          max: MATCHING_MAX_ITEMS,
        })}
        emptyText={t("pageBlocks.matchingNoRight")}
        availableTitle={t("pageBlocks.matchingAvailableRight")}
        options={options.filter((o) => !leftIds.includes(o.id))}
        selectedIds={rightIds}
        max={MATCHING_MAX_ITEMS}
        onChange={changeRight}
      />

      {leftIds.length > 0 && rightIds.length > 0 && (
        <fieldset className="space-y-3 rounded-md border p-3">
          <legend className="px-1 text-sm font-medium">
            {t("pageBlocks.matchingPairsTitle")}
          </legend>
          {leftIds.map((leftId) => (
            <div
              key={leftId}
              className="flex flex-wrap items-center gap-2 text-sm"
            >
              <span className="min-w-0 max-w-[40%] truncate font-medium">
                {nameOf(leftId)}
              </span>
              <span aria-hidden="true">→</span>
              <Select
                value={rightOf(leftId) || NO_PAIR}
                onValueChange={(v) => setPair(leftId, v === NO_PAIR ? "" : v)}
              >
                <SelectTrigger
                  className="w-56 max-w-full"
                  aria-label={t("pageBlocks.matchingPairFor", {
                    label: nameOf(leftId),
                  })}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_PAIR}>
                    {t("pageBlocks.matchingNoPair")}
                  </SelectItem>
                  {rightIds.map((rightId) => (
                    <SelectItem key={rightId} value={rightId}>
                      {nameOf(rightId)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </fieldset>
      )}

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
              leftIds,
              rightIds,
              pairs,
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
