import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  emptyPlacements,
  isBankReusable,
  isChipAvailable,
  isComplete,
  placeChip,
  removeFromBlank,
  swapBlanks,
} from "@/lib/dragDropPlacement";
import { countBlanks, splitPromptSegments } from "@/lib/blankTokens";
import { lessonImageUrl } from "@/lib/lessonImages";
import {
  type ActivityAnswerResult,
  type DragDropChip,
  type DragDropPlacements,
  type DragDropPublicContent,
} from "@/lib/pageBlocks";
import { cn, shuffle } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";

type Status =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | { kind: "correct"; explanation?: string };

interface Props {
  content: DragDropPublicContent;
  check: (placements: DragDropPlacements) => Promise<ActivityAnswerResult>;
  /** Builder preview: keep the chips in the order the teacher wrote them (visitors get a shuffle). */
  authoredOrder?: boolean;
}

const BANK_AREA = "bank";
const chipDragId = (id: string) => `chip:${id}`;
const blankDragId = (i: number) => `blank:${i}`;
const slotDropId = (i: number) => `slot:${i}`;

/** Announcements are our own live region; dnd-kit's default "draggable item …" chatter is silenced. */
const SILENT = {
  onDragStart: () => undefined,
  onDragMove: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
};

/**
 * A drag-and-drop activity: a text with blanks and a bank of word chips. Chips are dragged into
 * blanks (mouse or touch), or selected and then tapped into a blank (keyboard / screen reader
 * friendly); a placed chip can be dragged to another blank (swap), back to the bank, or tapped to
 * remove. Comprobar is enabled once every blank is filled and asks `check` (the server on the public
 * page, a local comparison in the builder). A wrong arrangement can be changed and re-checked; the
 * right one locks the activity and shows the explanation, if any. Nothing is stored: state lives here
 * only, so a reload resets it. Visitors see the bank in a shuffled order, fixed until the next load.
 */
export function DragDropBlockView({ content, check, authoredOrder }: Props) {
  const { t } = useTranslation();
  const hintId = useId();
  const pictures = content.pictures ?? [];
  const pictureLayout = pictures.length > 0;
  const blankCount = pictureLayout
    ? pictures.length
    : countBlanks(content.prompt);
  const reusable = isBankReusable(content);
  const bankKey = content.bank.map((c) => c.id).join(",");

  // The shuffle runs after mount so the server-rendered markup matches the first client render.
  const [bank, setBank] = useState<DragDropChip[]>(content.bank);
  useEffect(() => {
    setBank(authoredOrder ? content.bank : shuffle(content.bank));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankKey, authoredOrder]);

  const [placements, setPlacements] = useState<DragDropPlacements>(() =>
    emptyPlacements(blankCount),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [failed, setFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  // A different shape (the teacher edited the preview) starts over.
  useEffect(() => {
    setPlacements(emptyPlacements(blankCount));
    setSelected(null);
    setStatus({ kind: "idle" });
    setFailed(false);
  }, [blankCount, bankKey]);

  const locked = status.kind === "correct" || status.kind === "checking";
  const complete = isComplete(placements);
  const segments = useMemo(
    () => splitPromptSegments(content.prompt),
    [content.prompt],
  );
  const labelOf = (id: string | null) =>
    content.bank.find((c) => c.id === id)?.label ?? "";

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  /** Every change of the arrangement clears a previous wrong/failed message. */
  const arrange = (next: DragDropPlacements, message?: string) => {
    setPlacements(next);
    setSelected(null);
    if (status.kind === "wrong") setStatus({ kind: "idle" });
    setFailed(false);
    if (message) setAnnouncement(message);
  };

  const place = (blank: number, chipId: string) => {
    arrange(
      placeChip(placements, blank, chipId, reusable),
      t("pageBlocks.dragDropPlaced", { word: labelOf(chipId), n: blank + 1 }),
    );
  };

  const remove = (blank: number) => {
    arrange(
      removeFromBlank(placements, blank),
      t("pageBlocks.dragDropRemoved", { n: blank + 1 }),
    );
  };

  const onBlankClick = (blank: number) => {
    if (locked) return;
    if (selected) place(blank, selected);
    else if (placements[blank] !== null) remove(blank);
  };

  const onChipClick = (chipId: string) => {
    if (locked || !isChipAvailable(chipId, placements, reusable)) return;
    setSelected((cur) => (cur === chipId ? null : chipId));
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (locked || !over) return;
    const from = String(active.id);
    const to = String(over.id);
    if (from.startsWith("chip:") && to.startsWith("slot:")) {
      place(Number(to.slice(5)), from.slice(5));
    } else if (from.startsWith("blank:")) {
      const source = Number(from.slice(6));
      if (to.startsWith("slot:")) {
        arrange(swapBlanks(placements, source, Number(to.slice(5))));
      } else if (to === BANK_AREA) {
        remove(source);
      }
    }
  };

  const runCheck = async () => {
    if (locked || !complete) return;
    const before = status;
    setFailed(false);
    setStatus({ kind: "checking" });
    try {
      const result = await check(placements);
      setStatus(
        result.correct
          ? { kind: "correct", explanation: result.explanation }
          : { kind: "wrong" },
      );
    } catch {
      setStatus(before);
      setFailed(true);
    }
  };

  const message = failed
    ? t("pageBlocks.activityCheckFailed")
    : status.kind === "correct"
      ? t("pageBlocks.activityCorrect")
      : status.kind === "wrong"
        ? t("pageBlocks.activityIncorrect")
        : status.kind === "checking"
          ? t("pageBlocks.activityChecking")
          : "";

  return (
    <GroupBlockFrame className="my-6 space-y-4">
      <DndContext
        sensors={sensors}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements: SILENT,
          screenReaderInstructions: { draggable: t("pageBlocks.dragDropHelp") },
        }}
      >
        <p className="text-sm text-muted-foreground">
          {t("pageBlocks.dragDropHelp")}
        </p>

        <BankArea locked={locked}>
          {bank.map((chip) => (
            <BankChip
              key={chip.id}
              chip={chip}
              available={isChipAvailable(chip.id, placements, reusable)}
              selected={selected === chip.id}
              disabled={locked}
              onClick={() => onChipClick(chip.id)}
            />
          ))}
        </BankArea>

        {pictureLayout ? (
          <div className="space-y-3">
            {content.prompt.trim() !== "" && (
              <p className="whitespace-pre-wrap text-base font-medium">
                {content.prompt}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pictures.map((pic, i) => (
                <figure key={i} className="space-y-2">
                  <img
                    src={lessonImageUrl(pic.imageId, pic.version)}
                    alt={pic.alt}
                    loading="lazy"
                    draggable={false}
                    className="aspect-[8/5] w-full rounded-md border object-cover"
                  />
                  <BlankSlot
                    index={i}
                    block
                    word={labelOf(placements[i] ?? null)}
                    filled={placements[i] !== null}
                    armed={selected !== null}
                    locked={locked}
                    result={status.kind === "correct" ? "correct" : null}
                    onClick={() => onBlankClick(i)}
                  />
                </figure>
              ))}
            </div>
            {selected && (
              <p className="text-xs text-primary">
                {t("learning.exercisePage.selectedHint", {
                  word: labelOf(selected),
                })}
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border bg-card p-3">
            <div className="text-base font-medium leading-[2.75rem]">
              {segments.map((seg, i) =>
                seg.type === "text" ? (
                  <span key={i} className="whitespace-pre-wrap">
                    {seg.text}
                  </span>
                ) : (
                  <BlankSlot
                    key={i}
                    index={seg.index}
                    word={labelOf(placements[seg.index] ?? null)}
                    filled={placements[seg.index] !== null}
                    armed={selected !== null}
                    locked={locked}
                    result={status.kind === "correct" ? "correct" : null}
                    onClick={() => onBlankClick(seg.index)}
                  />
                ),
              )}
            </div>
            {selected && (
              <p className="mt-2 text-xs text-primary">
                {t("learning.exercisePage.selectedHint", {
                  word: labelOf(selected),
                })}
              </p>
            )}
          </div>
        )}
      </DndContext>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          onClick={() => void runCheck()}
          disabled={!complete || locked}
          aria-describedby={complete ? undefined : hintId}
        >
          {t("pageBlocks.dragDropCheck")}
        </Button>
        {!complete && !locked && (
          <p id={hintId} className="text-sm text-muted-foreground">
            {t("pageBlocks.dragDropFillAll")}
          </p>
        )}
      </div>

      <div aria-live="polite" className="min-h-5 text-center text-sm">
        {message !== "" && (
          <p
            className={cn(
              "font-medium",
              failed
                ? "text-destructive"
                : status.kind === "correct"
                  ? "text-green-700 dark:text-green-400"
                  : status.kind === "wrong"
                    ? "text-red-700 dark:text-red-400"
                    : "text-muted-foreground",
            )}
          >
            {message}
          </p>
        )}
        {status.kind === "correct" && status.explanation && (
          <p className="mt-1 text-muted-foreground">{status.explanation}</p>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </GroupBlockFrame>
  );
}

/** The word bank: also a drop target, so a placed chip can be dragged back into it. */
function BankArea({
  locked,
  children,
}: {
  locked: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({
    id: BANK_AREA,
    disabled: locked,
  });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 p-3 transition",
        isOver && "border-primary bg-primary/10",
      )}
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">
        {t("learning.exercisePage.wordBank")}
      </p>
      <div className="flex min-h-10 flex-wrap gap-2">{children}</div>
    </div>
  );
}

function BankChip({
  chip,
  available,
  selected,
  disabled,
  onClick,
}: {
  chip: DragDropChip;
  available: boolean;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: chipDragId(chip.id),
      disabled: disabled || !available,
    });
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      type="button"
      onClick={onClick}
      disabled={disabled || !available}
      aria-pressed={selected}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "touch-none select-none rounded-md border px-3 py-2 text-base font-medium shadow-sm",
        // No transition while dragging: it would smooth the transform and lag behind the pointer.
        isDragging
          ? "relative z-50 cursor-grabbing shadow-lg transition-none"
          : "transition",
        !available
          ? "cursor-not-allowed border-muted bg-muted text-muted-foreground/60 opacity-50 shadow-none"
          : disabled
            ? "cursor-default border-border bg-background opacity-70"
            : selected
              ? "cursor-grab border-primary bg-primary text-primary-foreground ring-2 ring-primary/30"
              : "cursor-grab border-border bg-background hover:border-primary hover:bg-muted",
      )}
    >
      {chip.label}
    </button>
  );
}

function BlankSlot({
  index,
  block,
  word,
  filled,
  armed,
  locked,
  result,
  onClick,
}: {
  index: number;
  /** Picture layout: a full-width box under its picture instead of an inline blank. */
  block?: boolean;
  word: string;
  filled: boolean;
  armed: boolean;
  locked: boolean;
  result: "correct" | null;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  const drop = useDroppable({ id: slotDropId(index), disabled: locked });
  const drag = useDraggable({
    id: blankDragId(index),
    disabled: locked || !filled,
  });
  return (
    <button
      ref={(node) => {
        drop.setNodeRef(node);
        drag.setNodeRef(node);
      }}
      {...drag.attributes}
      {...drag.listeners}
      type="button"
      onClick={onClick}
      disabled={locked}
      aria-label={
        filled
          ? t("pageBlocks.dragDropBlankFilled", { n: index + 1, word })
          : t("pageBlocks.dragDropBlankEmpty", { n: index + 1 })
      }
      style={{ transform: CSS.Translate.toString(drag.transform) }}
      className={cn(
        "touch-none select-none items-center justify-center rounded-md border-2 border-dashed px-2 text-base",
        block
          ? "flex h-12 w-full"
          : "mx-1 inline-flex h-10 min-w-28 align-baseline",
        filled
          ? "border-solid border-primary/50 bg-primary/10 font-medium text-foreground"
          : "bg-muted/30 text-muted-foreground",
        drop.isOver && "border-primary bg-primary/20 ring-2 ring-primary/20",
        armed && !filled && !locked && "border-primary animate-pulse",
        result === "correct" &&
          "border-green-600 bg-green-50 dark:bg-green-950",
        drag.isDragging
          ? "relative z-50 shadow-lg transition-none"
          : "transition",
        locked ? "cursor-default" : filled ? "cursor-grab" : "cursor-pointer",
      )}
    >
      {filled ? word : t("learning.exercisePage.dropHere")}
    </button>
  );
}
