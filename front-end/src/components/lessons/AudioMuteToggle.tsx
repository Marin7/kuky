import { useTranslation } from "react-i18next";
import { Volume2, VolumeX } from "lucide-react";
import { usePageAudio } from "./PageAudioContext";

/**
 * The page's mute control (spec 081): a speaker toggle in the lesson title line, left of the close X.
 * Muting stops the playing clip at once; clicks then keep their normal behaviour without sound. The
 * choice belongs to the page currently shown (the provider is remounted for every page). Renders
 * nothing outside a PageAudioProvider; callers show it only when the page has audio.
 */
export function AudioMuteToggle() {
  const { t } = useTranslation();
  const audio = usePageAudio();
  if (!audio) return null;
  const label = audio.muted
    ? t("lessonView.audio.unmute")
    : t("lessonView.audio.mute");
  const Icon = audio.muted ? VolumeX : Volume2;
  return (
    <button
      type="button"
      aria-pressed={audio.muted}
      aria-label={t("lessonView.audio.mute")}
      title={label}
      onClick={() => audio.setMuted(!audio.muted)}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none aria-pressed:text-foreground"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
