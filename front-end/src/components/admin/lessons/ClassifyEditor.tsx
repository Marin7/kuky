import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CLASSIFY_EXPLANATION_MAX_LENGTH,
  CLASSIFY_MAX_CATEGORIES,
  CLASSIFY_MAX_ITEMS,
  CLASSIFY_PROMPT_MAX_LENGTH,
  type ClassifyContent,
  type ClassifyItemLink,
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

const NONE = "__none__";

interface Props {
  activityId: string;
  initial: ClassifyContent;
  /** Every group of the page, labelled with its category name: the pool the categories come from. */
  categoryOptions: LinkableBlock[];
  /** Every button, text and image block of the page: the pool the items come from. */
  itemOptions: LinkableBlock[];
  saving: boolean;
  error: string | null;
  onSave: (value: ClassifyContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/**
 * Edits a classify activity (spec 087): instruction, optional explanation, which groups of the page are its
 * categories (in display order), which button, text and image blocks are its items, and the category each
 * item belongs to. The blocks stay where they are on the page.
 */
export function ClassifyEditor({
  activityId,
  initial,
  categoryOptions,
  itemOptions,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [categoryIds, setCategoryIds] = useState(initial.categoryIds);
  const [items, setItems] = useState<ClassifyItemLink[]>(initial.items);

  const itemsKey = (list: ClassifyItemLink[]) =>
    list.map((i) => `${i.id}:${i.categoryId ?? ""}`).join(",");
  const dirty =
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    categoryIds.join(",") !== initial.categoryIds.join(",") ||
    itemsKey(items) !== itemsKey(initial.items);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const labelOf = (options: LinkableBlock[], id: string) =>
    options.find((o) => o.id === id)?.label.trim() ||
    t("pageBlocks.linkedDragDropNoLabel");

  /** Keeps each kept item's category; a dropped category leaves its items without one. */
  const changeCategories = (next: string[]) => {
    setCategoryIds(next);
    setItems((list) =>
      list.map((i) =>
        i.categoryId !== null && !next.includes(i.categoryId)
          ? { ...i, categoryId: null }
          : i,
      ),
    );
  };
  const changeItems = (ids: string[]) =>
    setItems((list) =>
      ids.map(
        (id) => list.find((i) => i.id === id) ?? { id, categoryId: null },
      ),
    );
  const setCategory = (id: string, categoryId: string | null) =>
    setItems((list) =>
      list.map((i) => (i.id === id ? { ...i, categoryId } : i)),
    );

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="classify-prompt">
          {t("pageBlocks.classifyPromptLabel")}
        </Label>
        <Textarea
          id="classify-prompt"
          value={prompt}
          rows={2}
          maxLength={CLASSIFY_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: CLASSIFY_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="classify-explanation">
          {t("pageBlocks.classifyExplanationLabel")}
        </Label>
        <Textarea
          id="classify-explanation"
          value={explanation}
          rows={2}
          maxLength={CLASSIFY_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: CLASSIFY_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("pageBlocks.classifyCategoriesHelp")}
      </p>
      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.classifyCategoriesTitle", {
          count: categoryIds.length,
          max: CLASSIFY_MAX_CATEGORIES,
        })}
        emptyText={t("pageBlocks.classifyNoCategories")}
        availableTitle={t("pageBlocks.classifyAvailableGroups")}
        options={categoryOptions}
        selectedIds={categoryIds}
        max={CLASSIFY_MAX_CATEGORIES}
        numbered
        onChange={changeCategories}
      />

      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.classifyItemsTitle", {
          count: items.length,
          max: CLASSIFY_MAX_ITEMS,
        })}
        emptyText={t("pageBlocks.classifyNoItems")}
        availableTitle={t("pageBlocks.classifyAvailableItems")}
        options={itemOptions}
        selectedIds={items.map((i) => i.id)}
        max={CLASSIFY_MAX_ITEMS}
        onChange={changeItems}
      />

      {items.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">
            {t("pageBlocks.classifyAssignTitle")}
          </p>
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-2 py-1.5"
              >
                <span className="min-w-0 truncate text-sm">
                  {labelOf(itemOptions, item.id)}
                </span>
                <Select
                  value={item.categoryId ?? NONE}
                  onValueChange={(v) =>
                    setCategory(item.id, v === NONE ? null : v)
                  }
                >
                  <SelectTrigger
                    className="h-8 w-48"
                    aria-label={t("pageBlocks.classifyCategorySelect", {
                      item: labelOf(itemOptions, item.id),
                    })}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>
                      {t("pageBlocks.classifyNoCategory")}
                    </SelectItem>
                    {categoryIds.map((id, i) => (
                      <SelectItem key={id} value={id}>
                        {`${i + 1}. ${labelOf(categoryOptions, id)}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button
          disabled={saving}
          onClick={() => onSave({ prompt, explanation, categoryIds, items })}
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
