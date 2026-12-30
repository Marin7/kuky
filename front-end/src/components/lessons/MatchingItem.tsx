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
import { useMatchingItem, type MatchingSide } from "./MatchingContext";

// Full class strings so Tailwind can see them at build time. Each pair has its own colour; its number is only read out.
const PAIR_BADGE = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-orange-600",
  "bg-purple-600",
  "bg-pink-600",
  "bg-cyan-700",
  "bg-lime-700",
  "bg-rose-700",
  "bg-indigo-600",
  "bg-teal-700",
];
const PAIR_RING = [
  "ring-blue-600",
  "ring-emerald-600",
  "ring-orange-600",
  "ring-purple-600",
  "ring-pink-600",
  "ring-cyan-700",
  "ring-lime-700",
  "ring-rose-700",
  "ring-indigo-600",
  "ring-teal-700",
];

export type MatchingItemBlock =
  | { type: "BUTTON"; content: ButtonBlockContent }
  | { type: "TEXT"; content: RichTextDoc & BlockAudioRef }
  | { type: "IMAGE"; content: ImageBlockContent };

/**
 * A button, text or image block linked as an item of a matching activity (spec 077). Activate it
 * (click, Enter or Space) to select it, then activate an item of the other side to pair them. The
 * pair is checked at once: a right one is greyed out and can no longer be activated, a wrong one is
 * marked for a second and then unselected. Shows its pair colour, with a check or cross once checked. It stays where the teacher put it. Rendered only inside a MatchingProvider.
 */
export function MatchingItem({
  activityId,
  blockId,
  side,
  block,
}: {
  activityId: string;
  blockId: string;
  side: MatchingSide;
  block: MatchingItemBlock;
}) {
  const { t } = useTranslation();
  const item = useMatchingItem(activityId, blockId, side);
  if (!item) return null;
  const n = item.pairNumber;
  const colour = n === null ? 0 : (n - 1) % PAIR_BADGE.length;

  const plain =
    block.type === "BUTTON"
      ? block.content.label
      : block.type === "TEXT"
        ? richTextPlain(block.content)
        : block.content.alt || t("pageBlocks.matchingImage");
  const name = [
    plain,
    n !== null ? t("pageBlocks.matchingPairedAs", { n }) : null,
    item.mark === true ? t("pageBlocks.matchingMarkRight") : null,
    item.mark === false ? t("pageBlocks.matchingMarkWrong") : null,
  ]
    .filter(Boolean)
    .join(", ");

  // One ring colour only: the check result wins over the pair colour (class order does not decide).
  const ringColour =
    item.mark === true
      ? "ring-green-600"
      : item.mark === false
        ? "ring-red-600"
        : PAIR_RING[colour];
  const frame = cn(
    "relative rounded-lg transition-shadow",
    // Buttons sit close together in a word bank; their outlines may overlap a little.
    block.type !== "BUTTON" && "p-2",
    item.selected && "ring-4 ring-primary ring-offset-2",
    !item.selected && n !== null && cn("ring-2 ring-offset-2", ringColour),
  );
  const badge =
    n !== null && item.mark !== null ? (
      <span
        aria-hidden="true"
        className={cn(
          "absolute -left-2 -top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full text-white",
          PAIR_BADGE[colour],
        )}
      >
        {item.mark ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
      </span>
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
        <div className={cn("flex justify-center", item.found && "grayscale")}>
          <ButtonBlockView
            bare
            content={block.content}
            pressed={item.selected}
            disabled={item.locked}
            state={
              // A found pair is greyed instead of ringed; its badge still has the check mark.
              item.mark === true && !item.found
                ? "correct"
                : item.mark === false
                  ? "wrong"
                  : null
            }
            onClick={item.toggle}
          />
        </div>
        <span className="sr-only">{name}</span>
      </div>,
    );
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      item.toggle();
    } else if (e.key === "Escape") {
      item.clear();
    }
  };
  return withIcon(
    <div
      role="button"
      tabIndex={item.locked ? -1 : 0}
      aria-pressed={item.selected}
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
      {/* Links and images inside never act on their own: activating the item selects it. */}
      <div
        className={cn(
          "pointer-events-none select-none",
          item.found && "opacity-60 grayscale",
        )}
      >
        {block.type === "TEXT" ? (
          <RichTextDocument doc={block.content} />
        ) : (
          <ImageBlockView content={block.content} />
        )}
      </div>
    </div>,
  );
}
