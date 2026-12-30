import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { lessonImageUrl, type LessonImage } from "@/lib/lessonImages";
import {
  IMAGE_TEXT_MAX_LENGTH,
  type BlockAudioRef,
  type ImageBlockContent,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AudioAttachmentField,
  type AttachedAudio,
} from "./AudioAttachmentField";
import { ImageLibraryDialog } from "./ImageLibraryDialog";

interface Props {
  initial: ImageBlockContent;
  saving: boolean;
  error: string | null;
  onSave: (
    value: { alt: string; caption: string } & BlockAudioRef,
    imageId?: string,
  ) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

/** Edits an image block's alt text, caption and audio clip, and lets the teacher pick another library image. */
export function ImageBlockEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [alt, setAlt] = useState(initial.alt);
  const [caption, setCaption] = useState(initial.caption);
  const [audio, setAudio] = useState<AttachedAudio>({
    audioId: initial.audioId ?? null,
    audioVersion: initial.audioVersion,
  });
  const [picked, setPicked] = useState<LessonImage | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const dirty =
    alt !== initial.alt ||
    caption !== initial.caption ||
    audio.audioId !== (initial.audioId ?? null) ||
    (picked !== null && picked.id !== initial.imageId);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const imageId = picked?.id ?? initial.imageId;
  const version = picked?.version ?? initial.version;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <img
          src={lessonImageUrl(imageId, version)}
          alt={alt}
          className="max-h-40 max-w-full rounded border object-contain"
        />
        <Button
          variant="outline"
          disabled={saving}
          onClick={() => setLibraryOpen(true)}
        >
          {t("pageBlocks.changeImage")}
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="image-alt">{t("pageBlocks.altLabel")}</Label>
        <Input
          id="image-alt"
          value={alt}
          maxLength={IMAGE_TEXT_MAX_LENGTH}
          onChange={(e) => setAlt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.altHelp")} ·{" "}
          {t("pageBlocks.characters", {
            count: alt.length,
            max: IMAGE_TEXT_MAX_LENGTH,
          })}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="image-caption">{t("pageBlocks.captionLabel")}</Label>
        <Input
          id="image-caption"
          value={caption}
          maxLength={IMAGE_TEXT_MAX_LENGTH}
          onChange={(e) => setCaption(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: caption.length,
            max: IMAGE_TEXT_MAX_LENGTH,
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
          onClick={() =>
            onSave(
              { alt, caption, audioId: audio.audioId },
              picked && picked.id !== initial.imageId ? picked.id : undefined,
            )
          }
        >
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
      </div>

      <ImageLibraryDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        onSelect={setPicked}
      />
    </div>
  );
}
