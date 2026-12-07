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
  LINKED_DRAG_DROP_EXPLANATION_MAX_LENGTH,
  LINKED_DRAG_DROP_MAX_ITEMS,
  LINKED_DRAG_DROP_MAX_TARGETS,
  LINKED_DRAG_DROP_PROMPT_MAX_LENGTH,
  type LinkedDragDropContent,
  type LinkedDragDropTarget,
} from "@/lib/pageBlocks";
import { LinkedBlocksPicker, type LinkableBlock } from "./LinkedBlocksPicker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  activityId: string;
  initial: LinkedDragDropContent;
  /** Spec 082: the activity's saved instruction and explanation translations. */
  initialTranslations?: Translations | null;
  /** Every button of the page: the pool the items come from. */
  buttons: LinkableBlock[];
  /** Every text box of the page: the pool the targets come from. */
  textInputs: LinkableBlock[];
  saving: boolean;
  error: string | null;
  onSave: (value: WithTranslations<LinkedDragDropContent>) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

const targetsKey = (targets: LinkedDragDropTarget[]) =>
  targets.map((t) => `${t.id}:${t.acceptedIds.join("+")}`).join(",");

/**
 * Edits a linked drag-and-drop activity (spec 075): instruction, optional explanation, which
 * existing buttons are the draggable items, which existing text boxes are the drop targets (in
 * placement order) and which items each target accepts. Unlinking an item also removes it from the
 * accepted lists.
 */
export function LinkedDragDropEditor({
  activityId,
  initial,
  initialTranslations,
  buttons,
  textInputs,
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
  const [itemIds, setItemIds] = useState(initial.itemIds);
  const [targets, setTargets] = useState(initial.targets);

  const dirty =
    !sameTranslations(translations, initialTranslations) ||
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    itemIds.join(",") !== initial.itemIds.join(",") ||
    targetsKey(targets) !== targetsKey(initial.targets);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const labelOf = new Map(
    [...buttons, ...textInputs].map((b) => [b.id, b.label]),
  );
  const nameOf = (id: string) =>
    (labelOf.get(id) ?? "").trim() !== ""
      ? (labelOf.get(id) as string)
      : t("pageBlocks.linkedDragDropNoLabel");

  const changeItems = (next: string[]) => {
    setItemIds(next);
    // An unlinked item is no longer accepted anywhere.
    setTargets((all) =>
      all.map((tg) => ({
        ...tg,
        acceptedIds: tg.acceptedIds.filter((id) => next.includes(id)),
      })),
    );
  };

  const changeTargets = (ids: string[]) => {
    setTargets(
      ids.map(
        (id) => targets.find((tg) => tg.id === id) ?? { id, acceptedIds: [] },
      ),
    );
  };

  const toggleAccepted = (targetId: string, itemId: string) => {
    setTargets((all) =>
      all.map((tg) =>
        tg.id !== targetId
          ? tg
          : {
              ...tg,
              acceptedIds: tg.acceptedIds.includes(itemId)
                ? tg.acceptedIds.filter((id) => id !== itemId)
                : [...tg.acceptedIds, itemId],
            },
      ),
    );
  };

  // Two or more targets that can only ever take the same single item cannot all be filled.
  const onlyOptions = targets.map((tg) =>
    tg.acceptedIds.length === 1 ? tg.acceptedIds[0] : null,
  );
  const clash = onlyOptions.some(
    (id, i) => id !== null && onlyOptions.indexOf(id) !== i,
  );

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="linked-drag-prompt">
          {t("pageBlocks.linkedDragDropPromptLabel")}
        </Label>
        <Textarea
          id="linked-drag-prompt"
          value={prompt}
          rows={2}
          maxLength={LINKED_DRAG_DROP_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: LINKED_DRAG_DROP_PROMPT_MAX_LENGTH,
          })}
        </p>
        <TranslationFields
          kind="plain"
          field="prompt"
          label={t("pageBlocks.translations.promptField")}
          original={prompt}
          translations={translations}
          onChange={setTranslations}
          maxLength={LINKED_DRAG_DROP_PROMPT_MAX_LENGTH}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="linked-drag-explanation">
          {t("pageBlocks.linkedDragDropExplanationLabel")}
        </Label>
        <Textarea
          id="linked-drag-explanation"
          value={explanation}
          rows={2}
          maxLength={LINKED_DRAG_DROP_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: LINKED_DRAG_DROP_EXPLANATION_MAX_LENGTH,
          })}
        </p>
        <TranslationFields
          kind="multiline"
          field="explanation"
          label={t("pageBlocks.translations.explanationField")}
          original={explanation}
          translations={translations}
          onChange={setTranslations}
          maxLength={LINKED_DRAG_DROP_EXPLANATION_MAX_LENGTH}
        />
      </div>

      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.linkedDragDropItemsTitle", {
          count: itemIds.length,
          max: LINKED_DRAG_DROP_MAX_ITEMS,
        })}
        emptyText={t("pageBlocks.linkedDragDropNoItems")}
        availableTitle={t("pageBlocks.linkedDragDropAvailableItems")}
        options={buttons}
        selectedIds={itemIds}
        max={LINKED_DRAG_DROP_MAX_ITEMS}
        onChange={changeItems}
      />
      <LinkedBlocksPicker
        activityId={activityId}
        title={t("pageBlocks.linkedDragDropTargetsTitle", {
          count: targets.length,
          max: LINKED_DRAG_DROP_MAX_TARGETS,
        })}
        emptyText={t("pageBlocks.linkedDragDropNoTargets")}
        availableTitle={t("pageBlocks.linkedDragDropAvailableTargets")}
        options={textInputs}
        selectedIds={targets.map((tg) => tg.id)}
        max={LINKED_DRAG_DROP_MAX_TARGETS}
        onChange={changeTargets}
      />

      {targets.length > 0 && itemIds.length > 0 && (
        <fieldset className="space-y-3 rounded-md border p-3">
          <legend className="px-1 text-sm font-medium">
            {t("pageBlocks.linkedDragDropAcceptedLabel")}
          </legend>
          {targets.map((tg, i) => (
            <div key={tg.id} className="space-y-1.5">
              <p className="text-sm font-medium">
                {t("pageBlocks.linkedDragDropAcceptedFor", {
                  n: i + 1,
                  label: nameOf(tg.id),
                })}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {itemIds.map((itemId) => (
                  <label
                    key={itemId}
                    className="flex items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={tg.acceptedIds.includes(itemId)}
                      onChange={() => toggleAccepted(tg.id, itemId)}
                    />
                    {nameOf(itemId)}
                  </label>
                ))}
              </div>
            </div>
          ))}
          {clash && (
            <p
              role="status"
              className="text-xs text-amber-700 dark:text-amber-300"
            >
              {t("pageBlocks.linkedDragDropSameItemWarning")}
            </p>
          )}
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
              itemIds,
              targets,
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
