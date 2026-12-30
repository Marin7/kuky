import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  SORT_EXPLANATION_MAX_LENGTH,
  SORT_MAX_ITEMS,
  SORT_PROMPT_MAX_LENGTH,
  type SortContent,
} from "@/lib/pageBlocks";
import { LinkedBlocksPicker, type LinkableBlock } from "./LinkedBlocksPicker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  activityId: string;
  initial: SortContent;
  /** Every button, text and image block of the page: the pool the items come from. */
  options: LinkableBlock[];
  saving: boolean;
  error: string | null;
  onSave: (value: SortContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/**
 * Edits a sort activity (spec 086): instruction, optional explanation, and which existing button,
 * text and image blocks are its items, listed in their correct order (link, unlink, up/down). The
 * blocks stay where they are on the page.
 */
export function SortEditor({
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
  const [itemIds, setItemIds] = useState(initial.itemIds);
  const [arrows, setArrows] = useState(initial.arrows ?? false);

  const dirty =
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    arrows !== (initial.arrows ?? false) ||
    itemIds.join(",") !== initial.itemIds.join(",");

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="sort-prompt">{t("pageBlocks.sortPromptLabel")}</Label>
        <Textarea
          id="sort-prompt"
          value={prompt}
          rows={2}
          maxLength={SORT_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: SORT_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="sort-explanation">
          {t("pageBlocks.sortExplanationLabel")}
        </Label>
        <Textarea
          id="sort-explanation"
          value={explanation}
          rows={2}
          maxLength={SORT_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: SORT_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          className="h-4 w-4 accent-primary"
          checked={arrows}
          onChange={(e) => setArrows(e.target.checked)}
        />
        {t("pageBlocks.sortArrows")}
      </label>

      <p className="text-sm text-muted-foreground">
        {t("pageBlocks.sortOrderHelp")}
      </p>
      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.sortItemsTitle", {
          count: itemIds.length,
          max: SORT_MAX_ITEMS,
        })}
        emptyText={t("pageBlocks.sortNoItems")}
        availableTitle={t("pageBlocks.sortAvailable")}
        options={options}
        selectedIds={itemIds}
        max={SORT_MAX_ITEMS}
        numbered
        onChange={setItemIds}
      />

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button
          disabled={saving}
          onClick={() =>
            onSave({
              prompt,
              explanation,
              itemIds,
              ...(arrows && { arrows }),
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
