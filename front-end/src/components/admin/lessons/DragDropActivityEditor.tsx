import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { lessonImageUrl, type LessonImage } from "@/lib/lessonImages";
import { countBlanks } from "@/lib/blankTokens";
import {
  DRAG_DROP_ALT_MAX_LENGTH,
  DRAG_DROP_EXPLANATION_MAX_LENGTH,
  DRAG_DROP_LABEL_MAX_LENGTH,
  DRAG_DROP_MAX_ACCEPTED_PER_BLANK,
  DRAG_DROP_MAX_BANK_ITEMS,
  DRAG_DROP_MAX_BLANKS,
  DRAG_DROP_PROMPT_MAX_LENGTH,
  type DragDropChip,
  type DragDropContent,
} from "@/lib/pageBlocks";
import { genId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageLibraryDialog } from "./ImageLibraryDialog";

interface Props {
  initial: DragDropContent;
  saving: boolean;
  error: string | null;
  onSave: (value: DragDropContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

type Accepted = string[][];

interface Picture {
  imageId: string;
  version: number;
  alt: string;
}

/** The accepted chips of each blank, padded/trimmed to the number of blanks in the text. */
const fitAccepted = (accepted: Accepted, blankCount: number): Accepted =>
  Array.from({ length: blankCount }, (_, i) => accepted[i] ?? []);

/**
 * Edits a drag-and-drop activity: the text with `___` blanks, the chip bank, which chips are correct
 * for each blank and an explanation. The teacher's choices per blank follow the blanks' position in
 * the text; a deleted chip disappears from every blank.
 */
export function DragDropActivityEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const initialPictures: Picture[] =
    initial.blanks.length > 0 && initial.blanks.every((b) => b.imageId)
      ? initial.blanks.map((b, i) => ({
          imageId: b.imageId as string,
          version: initial.pictures?.[i]?.version ?? 1,
          alt: b.alt ?? "",
        }))
      : [];
  const [pictureLayout, setPictureLayout] = useState(
    initialPictures.length > 0,
  );
  const [pictures, setPictures] = useState<Picture[]>(initialPictures);
  /** Picture index being replaced, or -1 for a new picture; null = library closed. */
  const [libraryFor, setLibraryFor] = useState<number | null>(null);
  const [prompt, setPrompt] = useState(initial.prompt);
  const [bank, setBank] = useState<DragDropChip[]>(initial.bank);
  const [accepted, setAccepted] = useState<Accepted>(
    initial.blanks.map((b) => b.correctBankIds),
  );
  const [explanation, setExplanation] = useState(initial.explanation);
  const [problem, setProblem] = useState<string | null>(null);

  const blankCount = pictureLayout ? pictures.length : countBlanks(prompt);
  const shown = fitAccepted(accepted, blankCount);

  const dirty =
    pictureLayout !== initialPictures.length > 0 ||
    JSON.stringify(pictureLayout ? pictures : []) !==
      JSON.stringify(initialPictures) ||
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    JSON.stringify(bank) !== JSON.stringify(initial.bank) ||
    JSON.stringify(shown) !==
      JSON.stringify(
        fitAccepted(
          initial.blanks.map((b) => b.correctBankIds),
          blankCount,
        ),
      );

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const addChip = () => setBank((cur) => [...cur, { id: genId(), label: "" }]);

  const renameChip = (id: string, label: string) =>
    setBank((cur) => cur.map((c) => (c.id === id ? { ...c, label } : c)));

  const removeChip = (id: string) => {
    setBank((cur) => cur.filter((c) => c.id !== id));
    setAccepted((cur) => cur.map((ids) => ids.filter((x) => x !== id)));
  };

  const toggleAccepted = (blank: number, id: string, on: boolean) =>
    setAccepted((cur) => {
      const next = fitAccepted(cur, Math.max(cur.length, blankCount));
      const ids = next[blank].filter((x) => x !== id);
      next[blank] = on ? [...ids, id] : ids;
      return next;
    });

  const pickPicture = (image: LessonImage) => {
    const index = libraryFor;
    setLibraryFor(null);
    if (index === null) return;
    const next = { imageId: image.id, version: image.version };
    setPictures((cur) =>
      index < 0
        ? [...cur, { ...next, alt: "" }]
        : cur.map((p, i) => (i === index ? { ...p, ...next } : p)),
    );
  };

  const removePicture = (index: number) => {
    setPictures((cur) => cur.filter((_, i) => i !== index));
    setAccepted((cur) => cur.filter((_, i) => i !== index));
  };

  const save = () => {
    const text = prompt.trim();
    if (!pictureLayout && text === "") {
      setProblem(t("pageBlocks.dragDropPromptRequired"));
      return;
    }
    if (blankCount < 1) {
      setProblem(
        t(
          pictureLayout
            ? "pageBlocks.dragDropNeedPicture"
            : "pageBlocks.dragDropNeedBlank",
        ),
      );
      return;
    }
    if (blankCount > DRAG_DROP_MAX_BLANKS) {
      setProblem(
        t("pageBlocks.dragDropTooManyBlanks", { max: DRAG_DROP_MAX_BLANKS }),
      );
      return;
    }
    if (bank.length === 0) {
      setProblem(t("pageBlocks.dragDropNeedChips"));
      return;
    }
    if (bank.some((c) => c.label.trim() === "")) {
      setProblem(t("pageBlocks.dragDropChipEmpty"));
      return;
    }
    if (shown.some((ids) => ids.length === 0)) {
      setProblem(t("pageBlocks.dragDropNeedAccepted"));
      return;
    }
    setProblem(null);
    onSave({
      prompt: text,
      bank: bank.map((c) => ({ id: c.id, label: c.label.trim() })),
      blanks: shown.map((ids, i) =>
        pictureLayout
          ? {
              correctBankIds: ids,
              imageId: pictures[i].imageId,
              alt: pictures[i].alt.trim(),
            }
          : { correctBankIds: ids },
      ),
      explanation,
    });
  };

  return (
    <div className="space-y-5">
      <div
        role="radiogroup"
        aria-label={t("pageBlocks.dragDropLayoutLabel")}
        className="flex flex-wrap gap-2"
      >
        {[false, true].map((pic) => (
          <Button
            key={String(pic)}
            type="button"
            role="radio"
            aria-checked={pictureLayout === pic}
            variant={pictureLayout === pic ? "default" : "outline"}
            size="sm"
            onClick={() => setPictureLayout(pic)}
          >
            {t(
              pic
                ? "pageBlocks.dragDropLayoutPictures"
                : "pageBlocks.dragDropLayoutText",
            )}
          </Button>
        ))}
      </div>

      {pictureLayout && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">
            {t("pageBlocks.dragDropPicturesLabel", {
              count: pictures.length,
              max: DRAG_DROP_MAX_BLANKS,
            })}
          </legend>
          <p className="text-xs text-muted-foreground">
            {t("pageBlocks.dragDropPicturesHelp")}
          </p>
          <ul className="space-y-2">
            {pictures.map((pic, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2">
                <img
                  src={lessonImageUrl(pic.imageId, pic.version)}
                  alt=""
                  className="h-14 w-24 rounded border object-cover"
                />
                <Input
                  className="min-w-40 flex-1"
                  value={pic.alt}
                  maxLength={DRAG_DROP_ALT_MAX_LENGTH}
                  placeholder={t("pageBlocks.dragDropPictureAlt", { n: i + 1 })}
                  aria-label={t("pageBlocks.dragDropPictureAlt", { n: i + 1 })}
                  onChange={(e) =>
                    setPictures((cur) =>
                      cur.map((p, j) =>
                        j === i ? { ...p, alt: e.target.value } : p,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setLibraryFor(i)}
                >
                  {t("pageBlocks.dragDropChangePicture")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("pageBlocks.dragDropRemovePicture", {
                    n: i + 1,
                  })}
                  onClick={() => removePicture(i)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pictures.length >= DRAG_DROP_MAX_BLANKS}
            onClick={() => setLibraryFor(-1)}
          >
            <ImagePlus className="mr-2 h-4 w-4" />
            {t("pageBlocks.dragDropAddPicture")}
          </Button>
        </fieldset>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="dd-prompt">
          {pictureLayout
            ? t("pageBlocks.dragDropInstructionLabel")
            : t("pageBlocks.dragDropPromptLabel")}
        </Label>
        <Textarea
          id="dd-prompt"
          value={prompt}
          rows={3}
          maxLength={DRAG_DROP_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {!pictureLayout && <>{t("pageBlocks.dragDropPromptHelp")} </>}
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: DRAG_DROP_PROMPT_MAX_LENGTH,
          })}
          {!pictureLayout && (
            <>
              {" · "}
              {t("pageBlocks.dragDropBlankCount", {
                count: blankCount,
                max: DRAG_DROP_MAX_BLANKS,
              })}
            </>
          )}
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">
          {t("pageBlocks.dragDropChipsLabel", {
            count: bank.length,
            max: DRAG_DROP_MAX_BANK_ITEMS,
          })}
        </legend>
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.dragDropChipsHelp")}
        </p>
        <ul className="space-y-2">
          {bank.map((chip, i) => (
            <li key={chip.id} className="flex items-center gap-2">
              <Input
                value={chip.label}
                maxLength={DRAG_DROP_LABEL_MAX_LENGTH}
                placeholder={t("pageBlocks.dragDropChipPlaceholder")}
                aria-label={
                  t("pageBlocks.dragDropChipPlaceholder") + ` ${i + 1}`
                }
                onChange={(e) => renameChip(chip.id, e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("pageBlocks.dragDropRemoveChip", { n: i + 1 })}
                onClick={() => removeChip(chip.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={bank.length >= DRAG_DROP_MAX_BANK_ITEMS}
          onClick={addChip}
        >
          <Plus className="mr-2 h-4 w-4" />
          {t("pageBlocks.dragDropAddChip")}
        </Button>
      </fieldset>

      {blankCount > 0 && bank.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-medium">
            {t("pageBlocks.dragDropAcceptedLabel")}
          </p>
          {shown.map((ids, blank) => (
            <fieldset key={blank} className="rounded-md border p-3">
              <legend className="px-1 text-sm">
                {t(
                  pictureLayout
                    ? "pageBlocks.dragDropAcceptedForPicture"
                    : "pageBlocks.dragDropAcceptedFor",
                  { n: blank + 1 },
                )}
              </legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {bank.map((chip) => {
                  const checked = ids.includes(chip.id);
                  const boxId = `dd-${blank}-${chip.id}`;
                  return (
                    <div key={chip.id} className="flex items-center gap-2">
                      <Checkbox
                        id={boxId}
                        checked={checked}
                        disabled={
                          !checked &&
                          ids.length >= DRAG_DROP_MAX_ACCEPTED_PER_BLANK
                        }
                        onCheckedChange={(v) =>
                          toggleAccepted(blank, chip.id, v === true)
                        }
                      />
                      <Label
                        htmlFor={boxId}
                        className="cursor-pointer font-normal"
                      >
                        {chip.label.trim() || "…"}
                      </Label>
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="dd-explanation">
          {t("pageBlocks.activityExplanationLabel")}
        </Label>
        <Textarea
          id="dd-explanation"
          value={explanation}
          rows={2}
          maxLength={DRAG_DROP_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.activityExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: DRAG_DROP_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>

      <ImageLibraryDialog
        open={libraryFor !== null}
        onOpenChange={(o) => !o && setLibraryFor(null)}
        onSelect={pickPicture}
      />

      {(problem ?? error) && (
        <p role="alert" className="text-sm text-destructive">
          {problem ?? error}
        </p>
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
