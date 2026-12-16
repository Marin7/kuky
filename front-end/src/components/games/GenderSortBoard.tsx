import { useEffect } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useTranslation } from "react-i18next";
import { ArticleDropBox } from "@/components/games/ArticleDropBox";
import { FlyingWord } from "@/components/games/FlyingWord";
import { GenderSortStatus } from "@/components/games/GenderSortStatus";
import { MistakeReveal } from "@/components/games/MistakeReveal";
import type { Article, GenderSortCard } from "@/lib/genderSort";
import type { Flash, Mistake } from "@/lib/useGenderSortRound";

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
 * The play screen of "¿El o la?" (spec 093): status on top, the word in play (or the right
 * article after a mistake), and the "el" / "la" boxes. A word is sorted by dragging it onto a box,
 * by pressing a box, or with ← / E (el) and → / L (la); Enter continues after a mistake.
 */
export function GenderSortBoard({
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
  current: GenderSortCard | undefined;
  mistake: Mistake | null;
  flash: Flash | null;
  canSort: boolean;
  error: boolean;
  right: number;
  wrong: number;
  left: number;
  secondsLeft: number | null;
  onSort: (a: Article) => void;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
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
      if (e.key === "ArrowLeft" || k === "e") {
        e.preventDefault();
        onSort("EL");
      } else if (e.key === "ArrowRight" || k === "l") {
        e.preventDefault();
        onSort("LA");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mistake, canSort, onSort, onContinue]);

  const onDragEnd = (e: DragEndEvent) => {
    const target = e.over?.id;
    if (target === "EL" || target === "LA") onSort(target);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd} accessibility={QUIET}>
      <div className="flex flex-col gap-4">
        <GenderSortStatus
          right={right}
          wrong={wrong}
          left={left}
          secondsLeft={secondsLeft}
        />
        <div className="flex min-h-[9.5rem] items-center justify-center sm:min-h-[11rem]">
          {mistake ? (
            <MistakeReveal mistake={mistake} onContinue={onContinue} />
          ) : (
            current && (
              <FlyingWord key={current.id} card={current} disabled={!canSort} />
            )
          )}
        </div>
        {error && (
          <p role="alert" className="text-center text-sm text-destructive">
            {t("games.genderSort.networkError")}
          </p>
        )}
        <div className="flex gap-3 sm:gap-4">
          <ArticleDropBox
            article="EL"
            disabled={!canSort}
            flash={flash}
            onSort={onSort}
          />
          <ArticleDropBox
            article="LA"
            disabled={!canSort}
            flash={flash}
            onSort={onSort}
          />
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {t("games.genderSort.dragHelp")}
        </p>
      </div>
    </DndContext>
  );
}
