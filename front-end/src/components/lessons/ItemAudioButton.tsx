import type { SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";
import type { BlockAudioRef } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { AudioMark } from "./AudioMark";
import { useBlockAudio } from "./PageAudioContext";

const NAME_MAX_LENGTH = 60;

const stop = (e: SyntheticEvent) => e.stopPropagation();

/**
 * The sound icon of an activity item (spec 097): plays the item's clip from the start, or stops it while
 * it plays. It only ever touches audio: its events never reach the item, the category frame around it or
 * the drag handling, and it is never disabled, so a solved or locked item can still be heard. Named after
 * what the learner sees in the item — never after the clip, whose library name could give the answer away.
 */
export function ItemAudioButton({
  blockId,
  content,
  name,
}: {
  blockId: string;
  content: BlockAudioRef;
  /** The item's visible text; empty = a generic name. */
  name: string;
}) {
  const { t } = useTranslation();
  const audio = useBlockAudio(blockId, content);
  if (!audio.hasAudio) return null;
  const text = name.trim() || t("lessonView.audio.item");
  const item =
    text.length > NAME_MAX_LENGTH
      ? `${text.slice(0, NAME_MAX_LENGTH).trimEnd()}…`
      : text;
  const label = audio.playing
    ? t("lessonView.audio.stopItem", { item })
    : t("lessonView.audio.playItem", { item });
  return (
    <button
      type="button"
      aria-label={label}
      title={audio.failed ? t("lessonView.audio.failed") : undefined}
      onClick={(e) => {
        e.stopPropagation();
        audio.toggle();
      }}
      onPointerDown={stop}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") e.stopPropagation();
      }}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        audio.failed
          ? "border-destructive bg-background text-destructive"
          : audio.playing
            ? "border-primary bg-primary text-primary-foreground"
            : "border-primary/40 bg-background text-primary hover:bg-primary/10",
      )}
    >
      <AudioMark playing={audio.playing} failed={audio.failed} />
    </button>
  );
}
