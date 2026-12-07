import { useTranslation } from "react-i18next";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Speaker mark on a button or flip card with audio (spec 081). Decorative: the element's accessible
 * name already says it has audio. Pulses while its clip plays (static under reduced motion) and shows
 * a crossed-out speaker for a moment when the clip could not be played.
 */
export function AudioMark({
  playing,
  failed,
  className,
}: {
  playing?: boolean;
  failed?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const Icon = failed ? VolumeX : Volume2;
  return (
    <Icon
      aria-hidden="true"
      data-audio-state={failed ? "failed" : playing ? "playing" : "idle"}
      className={cn(
        "h-4 w-4 shrink-0",
        playing && !failed && "animate-pulse motion-reduce:animate-none",
        failed && "opacity-80",
        className,
      )}
    >
      {failed && <title>{t("lessonView.audio.failed")}</title>}
    </Icon>
  );
}
