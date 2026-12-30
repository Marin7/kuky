import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import type { ImageBlockContent } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ActivityFeedback } from "./ActivityBlockView";
import { useActivity } from "./ActivityContext";
import { ImageBlockView } from "./ImageBlockView";
import { ItemWithAudio } from "./ItemWithAudio";

/**
 * An image linked as an answer of a choice activity (spec 088): clicking it — or Enter/Space when
 * focused — checks it, exactly like a linked button (`LinkedButton`); nothing else happens (no
 * zoom). The result shows as a green/red ring plus an icon, never colour alone. A `<figure>` may
 * not sit inside a `<button>`, so this is a `role="button"` wrapper; it carries the accessible name
 * (the alt text, or "Respuesta N" for a decorative picture) and the inner `<img>` goes silent.
 * Outside an ActivityProvider it is an ordinary image. Its clip, if any, plays from the icon beside it (spec 097),
 * or only when it is the right answer (`soundOnCorrect`).
 */
export function LinkedImageAnswer({
  activityId,
  blockId,
  content,
  position,
  isAnchor,
}: {
  activityId: string;
  blockId: string;
  content: ImageBlockContent;
  /** 1-based place among the activity's answers in page reading order (for "Respuesta N"). */
  position: number;
  /** The activity's last answer in reading order carries its feedback underneath. */
  isAnchor: boolean;
}) {
  const { t } = useTranslation();
  const activity = useActivity(activityId);
  if (!activity) {
    return (
      <ItemWithAudio
        blockId={blockId}
        content={content}
        name={content.alt}
        layout="center"
        className="my-4"
      >
        <ImageBlockView content={content} />
      </ItemWithAudio>
    );
  }

  const status = activity.status;
  const state =
    (status.kind === "correct" || status.kind === "wrong") &&
    status.id === blockId
      ? status.kind
      : null;
  const locked = activity.locked;
  const answerLabel = t("pageBlocks.activityAnswer", { n: position });
  const choose = () => {
    if (!locked) void activity.choose(blockId);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose();
    }
  };

  return (
    <div className="my-4 text-center">
      <ItemWithAudio
        blockId={blockId}
        content={content}
        name={content.alt || answerLabel}
        layout="center"
        hideIcon={activity.soundOnCorrect}
      >
        <div
          role="button"
          tabIndex={locked ? -1 : 0}
          aria-label={content.alt || answerLabel}
          aria-disabled={locked || undefined}
          onClick={choose}
          onKeyDown={onKeyDown}
          className={cn(
            "relative inline-block max-w-full rounded-lg p-1 align-top transition-shadow focus-visible:outline-none",
            state === "correct"
              ? "ring-4 ring-green-500 ring-offset-2"
              : state === "wrong"
                ? "ring-4 ring-red-500 ring-offset-2"
                : locked
                  ? "opacity-60"
                  : "cursor-pointer ring-1 ring-border hover:ring-2 hover:ring-primary/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          )}
        >
          <ImageBlockView
            content={content}
            decorativeImg
            fallbackLabel={answerLabel}
            bare
          />
          {state && (
            <span
              className={cn(
                "absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-white shadow",
                state === "correct" ? "bg-green-600" : "bg-red-600",
              )}
            >
              {state === "correct" ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <X className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
          )}
        </div>
      </ItemWithAudio>
      {isAnchor && <ActivityFeedback activityId={activityId} />}
    </div>
  );
}
