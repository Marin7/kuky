import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { OddOneOutFeedback } from "@/components/games/OddOneOutFeedback";
import {
  OddOneOutItemButton,
  type ItemState,
} from "@/components/games/OddOneOutItemButton";
import { OddOneOutStatus } from "@/components/games/OddOneOutStatus";
import type { OddOneOutGroupCard } from "@/lib/oddOneOut";
import type { Feedback } from "@/lib/useOddOneOutRound";

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/**
 * The play screen (spec 095): status on top, the four items of the group, then the answer. An item
 * is picked by pressing it or with the keys 1–4; Enter continues. There is no way to end a round
 * early.
 */
export function OddOneOutBoard({
  group,
  itemIds,
  index,
  total,
  right,
  wrong,
  secondsLeft,
  canPick,
  pending,
  feedback,
  error,
  onPick,
  onContinue,
}: {
  group: OddOneOutGroupCard;
  itemIds: string[];
  index: number;
  total: number;
  right: number;
  wrong: number;
  secondsLeft: number | null;
  canPick: boolean;
  pending: string | null;
  feedback: Feedback | null;
  error: boolean;
  onPick: (id: string) => void;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const items = itemIds.flatMap((id) => group.items.filter((i) => i.id === id));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || isTyping(e.target))
        return;
      if (feedback) {
        // Enter on the focused Continuar button already continues; this covers focus elsewhere.
        if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          onContinue();
        }
        return;
      }
      if (!canPick) return;
      const n = ["1", "2", "3", "4"].indexOf(e.key);
      const id = n >= 0 ? itemIds[n] : undefined;
      if (id) {
        e.preventDefault();
        onPick(id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [feedback, canPick, itemIds, onPick, onContinue]);

  const stateOf = (id: string): ItemState => {
    if (!feedback) return pending === id ? "pending" : "idle";
    if (id === feedback.intruderId) return "intruder";
    return id === feedback.pickedId ? "wrong" : "other";
  };
  const intruder =
    group.items.find((i) => i.id === feedback?.intruderId)?.text ?? "";

  return (
    <div className="flex flex-col gap-4">
      <OddOneOutStatus
        index={index}
        total={total}
        right={right}
        wrong={wrong}
        secondsLeft={secondsLeft}
      />
      <p className="text-center font-medium">{t("games.oddOneOut.question")}</p>
      <ul
        key={group.id}
        className="grid grid-cols-1 gap-3 animate-in fade-in motion-reduce:animate-none sm:grid-cols-2"
      >
        {items.map((item, i) => (
          <li key={item.id}>
            <OddOneOutItemButton
              item={item}
              number={i + 1}
              state={stateOf(item.id)}
              disabled={!canPick}
              onPick={onPick}
            />
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {t("games.oddOneOut.networkError")}
        </p>
      )}
      <div className="min-h-[9rem]">
        {feedback ? (
          <OddOneOutFeedback
            key={group.id}
            correct={feedback.correct}
            intruder={intruder}
            explanation={feedback.explanation}
            onContinue={onContinue}
          />
        ) : (
          <p className="text-center text-xs text-muted-foreground">
            {t("games.oddOneOut.keyHelp")}
          </p>
        )}
      </div>
    </div>
  );
}
