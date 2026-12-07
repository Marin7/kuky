import { useTranslation } from "react-i18next";
import { Play, Square } from "lucide-react";
import { lessonAudioUrl } from "@/lib/lessonAudio";
import { usePageAudio } from "@/components/lessons/PageAudioContext";
import { Button } from "@/components/ui/button";

/**
 * Listen to a library clip in the builder (spec 081): play, or stop while it plays. Uses the builder's
 * page audio player, so only one clip sounds at a time; renders nothing outside a PageAudioProvider.
 */
export function AudioClipPlayButton({
  audioId,
  version,
  name,
}: {
  audioId: string;
  version: number;
  name: string;
}) {
  const { t } = useTranslation();
  const audio = usePageAudio();
  if (!audio) return null;
  // Its own key, so listening here never looks like a block of the page playing.
  const key = `library:${audioId}`;
  const playing = audio.playingKey === key;
  const failed = audio.failedKey === key;
  const label = playing
    ? t("lessonAudio.stop", { name })
    : t("lessonAudio.play", { name });
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={label}
      title={failed ? t("lessonView.audio.failed") : label}
      onClick={() => audio.toggle(key, lessonAudioUrl(audioId, version))}
      className={failed ? "border-destructive text-destructive" : undefined}
    >
      {playing ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
    </Button>
  );
}
