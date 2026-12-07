import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Volume2 } from "lucide-react";
import { formatDuration, type LessonAudio } from "@/lib/lessonAudio";
import { Button } from "@/components/ui/button";
import { AudioClipPlayButton } from "./AudioClipPlayButton";
import { AudioLibraryDialog } from "./AudioLibraryDialog";

export interface AttachedAudio {
  audioId: string | null;
  audioVersion?: number;
}

/**
 * The optional clip of a button or flip card (spec 081), in its block editor: **Añadir audio** opens
 * the audio library; once chosen it shows the clip with a play button, **Cambiar** and **Quitar**. The
 * choice is saved with the rest of the block (its `audioId` travels inside the content).
 */
export function AudioAttachmentField({
  value,
  onChange,
  hint,
}: {
  value: AttachedAudio;
  onChange: (next: AttachedAudio) => void;
  hint: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // What the library told us about the chosen clip; an existing block only knows the id.
  const [chosen, setChosen] = useState<LessonAudio | null>(null);
  const known = chosen && chosen.id === value.audioId ? chosen : null;

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{t("lessonAudio.fieldLabel")}</p>
      {value.audioId ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border p-2">
          <AudioClipPlayButton
            audioId={value.audioId}
            version={value.audioVersion ?? 1}
            name={known?.name ?? t("lessonAudio.attachedName")}
          />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-medium">
              {known?.name ?? t("lessonAudio.attachedName")}
            </p>
            {known && (
              <p className="text-xs text-muted-foreground">
                {formatDuration(known.durationMs)}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(true)}
          >
            {t("lessonAudio.change")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange({ audioId: null })}
          >
            {t("lessonAudio.remove")}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
        >
          <Volume2 className="mr-2 h-4 w-4" />
          {t("lessonAudio.add")}
        </Button>
      )}
      <p className="text-xs text-muted-foreground">{hint}</p>
      <AudioLibraryDialog
        open={open}
        onOpenChange={setOpen}
        onSelect={(audio) => {
          setChosen(audio);
          onChange({ audioId: audio.id, audioVersion: audio.version });
        }}
      />
    </div>
  );
}
