import { useEffect } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useTranslation } from "react-i18next";
import { ChoiceDropBox } from "@/components/games/ChoiceDropBox";
import { FlyingItem } from "@/components/games/FlyingItem";
import { ChoiceSortStatus } from "@/components/games/ChoiceSortStatus";
import { MistakeReveal } from "@/components/games/MistakeReveal";
import {
  SORT_KINDS,
  type Choice,
  type ChoiceSortCard,
  type SortKind,
} from "@/lib/choiceSort";
import type { Flash, Mistake } from "@/lib/useChoiceSortRound";

// dnd-kit's own screen-reader messages are silenced: the page announces words and results itself.
const QUIET = {
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
  screenReaderInstructions: { draggable: "" },
};

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/**
 * The play screen of a two-box sorting game (specs 093, 094): status on top, the item in play (or
 * the right answer after a mistake), and the two boxes. An item is sorted by dragging it onto a
 * box, by pressing a box, or with the kind's keys; Enter continues after a mistake.
 */
export function ChoiceSortBoard({
  kind,
  current,
  mistake,
  flash,
  canSort,
  error,
  right,
  wrong,
  left,
  secondsLeft,
  onSort,
  onContinue,
}: {
  kind: SortKind;
  current: ChoiceSortCard | undefined;
  mistake: Mistake | null;
  flash: Flash | null;
  canSort: boolean;
  error: boolean;
  right: number;
  wrong: number;
  left: number;
  secondsLeft: number | null;
  onSort: (c: Choice) => void;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const config = SORT_KINDS[kind];
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      if (mistake) {
        // Enter on the focused Continuar button already continues; this covers focus elsewhere.
        if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          onContinue();
        }
        return;
      }
      if (!canSort) return;
      const k = e.key.toLowerCase();
      const choice = config.choices.find((c) => config.keys[c]?.includes(k));
      if (choice) {
        e.preventDefault();
        onSort(choice);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mistake, canSort, onSort, onContinue, config]);

  const onDragEnd = (e: DragEndEvent) => {
    const target = e.over?.id;
    const choice = config.choices.find((c) => c === target);
    if (choice) onSort(choice);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd} accessibility={QUIET}>
      <div className="flex flex-col gap-4">
        <ChoiceSortStatus
          right={right}
          wrong={wrong}
          left={left}
          secondsLeft={secondsLeft}
        />
        <div className="flex min-h-[9.5rem] items-center justify-center sm:min-h-[11rem]">
          {mistake ? (
            <MistakeReveal
              kind={kind}
              mistake={mistake}
              onContinue={onContinue}
            />
          ) : (
            current && (
              <FlyingItem
                key={current.id}
                kind={kind}
                card={current}
                disabled={!canSort}
              />
            )
          )}
        </div>
        {error && (
          <p role="alert" className="text-center text-sm text-destructive">
            {t("games.choiceSort.networkError")}
          </p>
        )}
        <div className="flex gap-3 sm:gap-4">
          {config.choices.map((choice) => (
            <ChoiceDropBox
              key={choice}
              kind={kind}
              choice={choice}
              card={mistake?.card ?? current}
              disabled={!canSort}
              flash={flash}
              onSort={onSort}
            />
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {t(`games.${config.i18nKey}.dragHelp`)}
        </p>
      </div>
    </DndContext>
  );
}
