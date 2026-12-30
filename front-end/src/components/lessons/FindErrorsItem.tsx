import type { KeyboardEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import {
  richTextPlain,
  type BlockAudioRef,
  type ButtonBlockContent,
  type ImageBlockContent,
  type RichTextDoc,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { ImageBlockView } from "./ImageBlockView";
import { ItemWithAudio } from "./ItemWithAudio";
import { RichTextDocument } from "./RichTextDocument";
import { useFindErrorsItem } from "./FindErrorsContext";

export type FindErrorsItemBlock =
  | { type: "BUTTON"; content: ButtonBlockContent }
  | { type: "TEXT"; content: RichTextDoc & BlockAudioRef }
  | { type: "IMAGE"; content: ImageBlockContent };

/**
 * A button, text or image block linked as an item of a find-the-errors activity (spec 089). Activate it
 * (click, Enter or Space) to mark it as an error, again to unmark it. After a check each marked block shows
 * whether it is an error (ring + icon, never colour alone); once solved or revealed, a wrong block shows its
 * correction. It stays where the teacher put it. Rendered only inside a FindErrorsProvider.
 */
export function FindErrorsItem({
  activityId,
  blockId,
  block,
}: {
  activityId: string;
  blockId: string;
  block: FindErrorsItemBlock;
}) {
  const { t } = useTranslation();
  const item = useFindErrorsItem(activityId, blockId);
  if (!item) return null;

  const plain =
    block.type === "BUTTON"
      ? block.content.label
      : block.type === "TEXT"
        ? richTextPlain(block.content)
        : block.content.alt ||
          t("pageBlocks.findErrorsImage", { n: item.index + 1 });
  const name = [
    plain,
    item.result === true ? t("pageBlocks.findErrorsMarkRight") : null,
    item.result === false ? t("pageBlocks.findErrorsMarkWrong") : null,
    item.correction
      ? t("pageBlocks.findErrorsCorrection", { text: item.correction })
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  const frame = cn(
    "relative rounded-lg p-2 transition-shadow",
    item.marked && "ring-2 ring-offset-2",
    item.marked &&
      (item.result === true
        ? "ring-green-600"
        : item.result === false
          ? "ring-red-600"
          : "ring-primary"),
  );
  const badge =
    item.result !== null ? (
      <span
        aria-hidden="true"
        className={cn(
          "absolute -left-2 -top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full text-white",
          item.result ? "bg-green-600" : "bg-red-600",
        )}
      >
        {item.result ? (
          <Check className="h-3 w-3" />
        ) : (
          <X className="h-3 w-3" />
        )}
      </span>
    ) : null;
  const correction = item.correction ? (
    <p
      aria-hidden="true"
      className="mt-1 text-center text-sm font-medium text-green-700 dark:text-green-400"
    >
      → {item.correction}
    </p>
  ) : null;

  // The icon sits outside the item's frame: hearing an item never selects it (spec 097).
  const withIcon = (item: ReactNode) => (
    <ItemWithAudio
      blockId={blockId}
      content={block.content}
      name={plain}
      layout={block.type === "TEXT" ? "fill" : "center"}
    >
      {item}
    </ItemWithAudio>
  );

  if (block.type === "BUTTON") {
    return withIcon(
      <div className={frame}>
        {badge}
        <div className="flex justify-center py-1">
          <ButtonBlockView
            bare
            content={block.content}
            pressed={item.marked}
            disabled={item.locked}
            state={
              item.result === true
                ? "correct"
                : item.result === false
                  ? "wrong"
                  : null
            }
            onClick={item.toggle}
          />
        </div>
        {correction}
        <span className="sr-only">{name}</span>
      </div>,
    );
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      item.toggle();
    }
  };
  return withIcon(
    <div
      role="button"
      tabIndex={item.locked ? -1 : 0}
      aria-pressed={item.marked}
      aria-disabled={item.locked}
      aria-label={name}
      onClick={item.locked ? undefined : item.toggle}
      onKeyDown={item.locked ? undefined : onKeyDown}
      className={cn(
        frame,
        "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        item.locked && "cursor-default",
      )}
    >
      {badge}
      {/* Links and images inside never act on their own: activating the item marks it. */}
      <div className="pointer-events-none select-none">
        {block.type === "TEXT" ? (
          <RichTextDocument doc={block.content} />
        ) : (
          <ImageBlockView content={block.content} />
        )}
      </div>
      {correction}
    </div>,
  );
}
