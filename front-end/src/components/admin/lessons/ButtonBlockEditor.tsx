import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BUTTON_LABEL_MAX_LENGTH,
  type ButtonBlockContent,
  type ButtonColor,
  type ButtonSize,
} from "@/lib/pageBlocks";
import { ButtonBlockView } from "@/components/lessons/ButtonBlockView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AudioAttachmentField,
  type AttachedAudio,
} from "./AudioAttachmentField";
import { ColorSizePicker } from "./ColorSizePicker";

interface Props {
  initial: ButtonBlockContent;
  saving: boolean;
  error: string | null;
  onSave: (value: ButtonBlockContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits a button block's label, color, size and optional clip (spec 081) with a live preview. */
export function ButtonBlockEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [label, setLabel] = useState(initial.label);
  const [color, setColor] = useState<ButtonColor>(initial.color);
  const [size, setSize] = useState<ButtonSize>(initial.size);
  const [labelError, setLabelError] = useState(false);
  const [audio, setAudio] = useState<AttachedAudio>({
    audioId: initial.audioId ?? null,
    audioVersion: initial.audioVersion,
  });

  const dirty =
    label !== initial.label ||
    color !== initial.color ||
    size !== initial.size ||
    audio.audioId !== (initial.audioId ?? null);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const submit = () => {
    if (label.trim() === "") {
      setLabelError(true);
      return;
    }
    setLabelError(false);
    onSave({ label, color, size, audioId: audio.audioId });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="button-label">{t("pageBlocks.buttonLabelLabel")}</Label>
        <Input
          id="button-label"
          value={label}
          maxLength={BUTTON_LABEL_MAX_LENGTH}
          onChange={(e) => setLabel(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: label.length,
            max: BUTTON_LABEL_MAX_LENGTH,
          })}
        </p>
        {labelError && (
          <p className="text-sm text-destructive">
            {t("pageBlocks.buttonLabelRequired")}
          </p>
        )}
      </div>

      <ColorSizePicker
        color={color}
        size={size}
        onColorChange={setColor}
        onSizeChange={setSize}
        colorLabel={t("pageBlocks.buttonColorLabel")}
        sizeLabel={t("pageBlocks.buttonSizeLabel")}
      />

      <AudioAttachmentField
        value={audio}
        onChange={setAudio}
        hint={t("lessonAudio.buttonHint")}
      />

      <div>
        <p className="text-sm font-medium">{t("pageBlocks.buttonPreview")}</p>
        <div className="rounded-md border bg-background px-4">
          <ButtonBlockView
            blockId="preview"
            content={{
              label: label || " ",
              color,
              size,
              audioId: audio.audioId,
              audioVersion: audio.audioVersion,
            }}
          />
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
    </div>
  );
}
