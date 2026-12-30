import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TEXT_INPUT_LABEL_MAX_LENGTH,
  type TextInputBlockContent,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AudioAttachmentField,
  type AttachedAudio,
} from "./AudioAttachmentField";

interface Props {
  initial: TextInputBlockContent;
  saving: boolean;
  error: string | null;
  onSave: (value: TextInputBlockContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits a text input block's optional label and audio clip. */
export function TextInputBlockEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [label, setLabel] = useState(initial.label);
  const [audio, setAudio] = useState<AttachedAudio>({
    audioId: initial.audioId ?? null,
    audioVersion: initial.audioVersion,
  });

  const dirty =
    label !== initial.label || audio.audioId !== (initial.audioId ?? null);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="text-input-label">
          {t("pageBlocks.textInputLabelLabel")}
        </Label>
        <Input
          id="text-input-label"
          value={label}
          maxLength={TEXT_INPUT_LABEL_MAX_LENGTH}
          onChange={(e) => setLabel(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.textInputLabelHelp")}{" "}
          {t("pageBlocks.characters", {
            count: label.length,
            max: TEXT_INPUT_LABEL_MAX_LENGTH,
          })}
        </p>
      </div>

      <AudioAttachmentField
        value={audio}
        onChange={setAudio}
        hint={t("lessonAudio.itemHint")}
      />

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button
          disabled={saving}
          onClick={() => onSave({ label, audioId: audio.audioId })}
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
