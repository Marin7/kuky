import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { lessonImageUrl } from "@/lib/lessonImages";
import {
  FLIP_CARD_ALT_MAX_LENGTH,
  FLIP_CARD_ICONS,
  FLIP_CARD_LABEL_MAX_LENGTH,
  FLIP_CARD_TEXT_MAX_LENGTH,
  isFlipCardComplete,
  type ButtonColor,
  type ButtonSize,
  type FlipCardContent,
  type FlipCardIconId,
} from "@/lib/pageBlocks";
import { FlipCardBlockView } from "@/components/lessons/FlipCardBlockView";
import { FlipCardIcon } from "@/components/lessons/FlipCardIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AudioAttachmentField,
  type AttachedAudio,
} from "./AudioAttachmentField";
import { ColorSizePicker } from "./ColorSizePicker";
import { ImageLibraryDialog } from "./ImageLibraryDialog";
import { TranslationFields } from "./TranslationFields";
import {
  hasFieldTranslation,
  sameTranslations,
  translationsToSave,
  type Translations,
  type WithTranslations,
} from "@/lib/translations";

interface Props {
  id: string;
  initial: FlipCardContent;
  /** The card's saved translations (spec 082): front label and back text. */
  initialTranslations?: Translations | null;
  saving: boolean;
  error: string | null;
  onSave: (value: WithTranslations<FlipCardContent>) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

interface PickedImage {
  imageId: string;
  version: number;
}

/** What the teacher can change, in a fixed order (server responses add `version` and order keys differently). */
function cardKey(c: FlipCardContent): string {
  return JSON.stringify([
    c.front.kind,
    c.front.kind === "ICON" ? c.front.icon : c.front.imageId,
    c.front.kind === "IMAGE" ? c.front.alt : "",
    c.front.label,
    c.back.kind,
    c.back.kind === "TEXT" ? c.back.text : c.back.imageId,
    c.back.kind === "IMAGE" ? c.back.alt : "",
    c.color,
    c.size,
    c.audioId ?? null,
  ]);
}

/** Two mutually exclusive choices shown as a small toggle (radio group). */
function KindToggle<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <Button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          variant={value === o.value ? "default" : "outline"}
          size="sm"
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </Button>
      ))}
    </div>
  );
}

/** A picked library picture (thumbnail + change button), or the button to pick one. */
function PicturePicker({
  image,
  disabled,
  onPick,
}: {
  image: PickedImage | null;
  disabled: boolean;
  onPick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-3">
      {image && (
        <img
          src={lessonImageUrl(image.imageId, image.version)}
          alt=""
          className="h-20 w-20 rounded border object-contain"
        />
      )}
      <Button variant="outline" size="sm" disabled={disabled} onClick={onPick}>
        {image
          ? t("pageBlocks.changeImage")
          : t("pageBlocks.flipCardPickImage")}
      </Button>
    </div>
  );
}

/**
 * Edits a flip card (spec 080): the front (icon or library picture, optional label), the back
 * (short plain text or library picture), colour and size, with a live card that turns on click.
 */
export function FlipCardBlockEditor({
  id,
  initial,
  initialTranslations,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [frontKind, setFrontKind] = useState(initial.front.kind);
  const [icon, setIcon] = useState<FlipCardIconId>(
    initial.front.kind === "ICON" ? initial.front.icon : "lightbulb",
  );
  const [frontImage, setFrontImage] = useState<PickedImage | null>(
    initial.front.kind === "IMAGE"
      ? {
          imageId: initial.front.imageId,
          version: initial.front.version ?? 1,
        }
      : null,
  );
  const [frontAlt, setFrontAlt] = useState(
    initial.front.kind === "IMAGE" ? initial.front.alt : "",
  );
  const [label, setLabel] = useState(initial.front.label);
  const [backKind, setBackKind] = useState(initial.back.kind);
  const [backText, setBackText] = useState(
    initial.back.kind === "TEXT" ? initial.back.text : "",
  );
  const [backImage, setBackImage] = useState<PickedImage | null>(
    initial.back.kind === "IMAGE"
      ? { imageId: initial.back.imageId, version: initial.back.version ?? 1 }
      : null,
  );
  const [backAlt, setBackAlt] = useState(
    initial.back.kind === "IMAGE" ? initial.back.alt : "",
  );
  const [color, setColor] = useState<ButtonColor>(initial.color);
  const [size, setSize] = useState<ButtonSize>(initial.size);
  const [audio, setAudio] = useState<AttachedAudio>({
    audioId: initial.audioId ?? null,
    audioVersion: initial.audioVersion,
  });
  /** Which side the library dialog is picking for (null = closed). */
  const [picking, setPicking] = useState<"front" | "back" | null>(null);
  const [showProblems, setShowProblems] = useState(false);
  const [translations, setTranslations] = useState<Translations | undefined>(
    initialTranslations ?? undefined,
  );

  const value: FlipCardContent = {
    front:
      frontKind === "ICON"
        ? { kind: "ICON", icon, label }
        : {
            kind: "IMAGE",
            imageId: frontImage?.imageId ?? "",
            version: frontImage?.version,
            alt: frontAlt,
            label,
          },
    back:
      backKind === "TEXT"
        ? { kind: "TEXT", text: backText }
        : {
            kind: "IMAGE",
            imageId: backImage?.imageId ?? "",
            version: backImage?.version,
            alt: backAlt,
          },
    color,
    size,
    audioId: audio.audioId,
    audioVersion: audio.audioVersion,
  };

  const dirty =
    cardKey(value) !== cardKey(initial) ||
    !sameTranslations(translations, initialTranslations);
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const frontMissing = frontKind === "IMAGE" && !frontImage;
  const backMissing = backKind === "TEXT" ? backText.trim() === "" : !backImage;

  const submit = () => {
    if (!isFlipCardComplete(value)) {
      setShowProblems(true);
      return;
    }
    setShowProblems(false);
    onSave({
      ...value,
      translations: translationsToSave(translations, {
        label,
        text: backKind === "TEXT" ? backText : null,
      }),
    });
  };

  return (
    <div className="space-y-5">
      <fieldset className="space-y-3 rounded-md border p-3">
        <legend className="px-1 text-sm font-semibold">
          {t("pageBlocks.flipCardFront")}
        </legend>
        <KindToggle
          label={t("pageBlocks.flipCardFront")}
          value={frontKind}
          onChange={setFrontKind}
          options={[
            { value: "ICON", label: t("pageBlocks.flipCardKindIcon") },
            { value: "IMAGE", label: t("pageBlocks.flipCardKindImage") },
          ]}
        />
        {frontKind === "ICON" ? (
          <div
            className="flex flex-wrap gap-2"
            role="radiogroup"
            aria-label={t("pageBlocks.flipCardIconLabel")}
          >
            {FLIP_CARD_ICONS.map((i) => (
              <Button
                key={i}
                type="button"
                role="radio"
                aria-checked={icon === i}
                aria-label={t(`pageBlocks.flipCardIcons.${i}`)}
                title={t(`pageBlocks.flipCardIcons.${i}`)}
                variant={icon === i ? "default" : "outline"}
                size="icon"
                onClick={() => setIcon(i)}
              >
                <FlipCardIcon icon={i} className="h-5 w-5" />
              </Button>
            ))}
          </div>
        ) : (
          <>
            <PicturePicker
              image={frontImage}
              disabled={saving}
              onPick={() => setPicking("front")}
            />
            {showProblems && frontMissing && (
              <p className="text-sm text-destructive">
                {t("pageBlocks.flipCardImageRequired")}
              </p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="flip-front-alt">{t("pageBlocks.altLabel")}</Label>
              <Input
                id="flip-front-alt"
                value={frontAlt}
                maxLength={FLIP_CARD_ALT_MAX_LENGTH}
                onChange={(e) => setFrontAlt(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t("pageBlocks.altHelp")} ·{" "}
                {t("pageBlocks.characters", {
                  count: frontAlt.length,
                  max: FLIP_CARD_ALT_MAX_LENGTH,
                })}
              </p>
            </div>
          </>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="flip-label">
            {t("pageBlocks.flipCardLabelLabel")}
          </Label>
          <Input
            id="flip-label"
            value={label}
            maxLength={FLIP_CARD_LABEL_MAX_LENGTH}
            onChange={(e) => setLabel(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {t("pageBlocks.characters", {
              count: label.length,
              max: FLIP_CARD_LABEL_MAX_LENGTH,
            })}
          </p>
        </div>
        <TranslationFields
          kind="plain"
          field="label"
          label={t("pageBlocks.flipCardLabelLabel")}
          original={label}
          translations={translations}
          onChange={setTranslations}
          maxLength={FLIP_CARD_LABEL_MAX_LENGTH}
        />
      </fieldset>

      <fieldset className="space-y-3 rounded-md border p-3">
        <legend className="px-1 text-sm font-semibold">
          {t("pageBlocks.flipCardBack")}
        </legend>
        <KindToggle
          label={t("pageBlocks.flipCardBack")}
          value={backKind}
          onChange={setBackKind}
          options={[
            { value: "TEXT", label: t("pageBlocks.flipCardKindText") },
            { value: "IMAGE", label: t("pageBlocks.flipCardKindImage") },
          ]}
        />
        {backKind === "TEXT" ? (
          <div className="space-y-1.5">
            <Label htmlFor="flip-back-text">
              {t("pageBlocks.flipCardTextLabel")}
            </Label>
            <Textarea
              id="flip-back-text"
              value={backText}
              rows={3}
              maxLength={FLIP_CARD_TEXT_MAX_LENGTH}
              onChange={(e) => setBackText(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {t("pageBlocks.characters", {
                count: backText.length,
                max: FLIP_CARD_TEXT_MAX_LENGTH,
              })}
            </p>
            <TranslationFields
              kind="multiline"
              field="text"
              label={t("pageBlocks.flipCardTextLabel")}
              original={backText}
              translations={translations}
              onChange={setTranslations}
              maxLength={FLIP_CARD_TEXT_MAX_LENGTH}
            />
          </div>
        ) : (
          <>
            {hasFieldTranslation(translations, "text") && (
              <p className="text-xs text-destructive" role="status">
                {t("pageBlocks.translations.willRemove")}
              </p>
            )}
            <PicturePicker
              image={backImage}
              disabled={saving}
              onPick={() => setPicking("back")}
            />
            <div className="space-y-1.5">
              <Label htmlFor="flip-back-alt">{t("pageBlocks.altLabel")}</Label>
              <Input
                id="flip-back-alt"
                value={backAlt}
                maxLength={FLIP_CARD_ALT_MAX_LENGTH}
                onChange={(e) => setBackAlt(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t("pageBlocks.altHelp")} ·{" "}
                {t("pageBlocks.characters", {
                  count: backAlt.length,
                  max: FLIP_CARD_ALT_MAX_LENGTH,
                })}
              </p>
            </div>
          </>
        )}
        {showProblems && backMissing && (
          <p className="text-sm text-destructive">
            {t("pageBlocks.flipCardBackRequired")}
          </p>
        )}
      </fieldset>

      <ColorSizePicker
        color={color}
        size={size}
        onColorChange={setColor}
        onSizeChange={setSize}
        colorLabel={t("pageBlocks.flipCardColorLabel")}
        sizeLabel={t("pageBlocks.flipCardSizeLabel")}
      />

      <AudioAttachmentField
        value={audio}
        onChange={setAudio}
        hint={t("lessonAudio.flipCardHint")}
      />

      <div>
        <p className="text-sm font-medium">{t("pageBlocks.buttonPreview")}</p>
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.flipCardPreviewHint")}
        </p>
        <div className="rounded-md border bg-background px-4">
          {isFlipCardComplete(value) ? (
            <FlipCardBlockView id={`${id}-preview`} content={value} />
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t("pageBlocks.flipCardIncompleteHint")}
            </p>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button disabled={saving} onClick={submit}>
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
      </div>

      <ImageLibraryDialog
        open={picking !== null}
        onOpenChange={(open) => !open && setPicking(null)}
        onSelect={(image) => {
          const picked = { imageId: image.id, version: image.version };
          if (picking === "front") setFrontImage(picked);
          else setBackImage(picked);
          setPicking(null);
        }}
      />
    </div>
  );
}
