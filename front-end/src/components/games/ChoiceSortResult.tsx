import { Check, Minus, Repeat, RotateCcw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ItemText } from "@/components/games/ItemText";
import type { NextAction } from "@/components/games/RoundResult";
import { Button } from "@/components/ui/button";
import {
  SORT_KINDS,
  choiceLabel,
  type Choice,
  type ChoiceSortCard,
  type RevealedItem,
  type SortKind,
} from "@/lib/choiceSort";
import { formatClock } from "@/lib/useCountdown";
import type { SortOutcome } from "@/lib/useChoiceSortRound";
import { cn } from "@/lib/utils";

type Outcome = "WRONG" | "UNSORTED" | "RIGHT";
const ORDER: Record<Outcome, number> = { WRONG: 0, UNSORTED: 1, RIGHT: 2 };

/**
 * The end of a round (specs 093, 094): counts, time used and every item of the round with its right
 * answer — mistakes first, then items not sorted, then right ones — with the teacher's notes.
 */
export function ChoiceSortResult({
  kind: sortKind,
  roundIds,
  cards,
  results,
  revealed,
  usedSeconds,
  timedOut,
  missedCount,
  onPlayAgain,
  onReview,
  next,
}: {
  kind: SortKind;
  roundIds: string[];
  cards: Map<string, ChoiceSortCard>;
  results: Record<string, SortOutcome>;
  revealed: Record<string, RevealedItem>;
  usedSeconds: number;
  timedOut: boolean;
  missedCount: number;
  onPlayAgain: () => void;
  onReview: () => void;
  next?: NextAction;
}) {
  const { t } = useTranslation();
  const rows = roundIds
    .map((id) => {
      const r = results[id];
      const kind: Outcome =
        r === "RIGHT" ? "RIGHT" : r === "WRONG" ? "WRONG" : "UNSORTED";
      return { id, card: cards.get(id), answer: revealed[id], kind };
    })
    .filter((r) => r.card && r.answer)
    .sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
  const right = rows.filter((r) => r.kind === "RIGHT").length;
  const wrong = rows.filter((r) => r.kind === "WRONG").length;
  const unsorted = rows.length - right - wrong;
  const { choices, i18nKey } = SORT_KINDS[sortKind];
  const other = (c: Choice) => (c === choices[0] ? choices[1] : choices[0]);

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">
          {timedOut
            ? t("games.choiceSort.result.timeUp")
            : t("games.choiceSort.result.title")}
        </h2>
        <p className="mt-2 font-medium">
          {t("games.choiceSort.result.counts", { right, wrong, unsorted })}
        </p>
        <p className="text-sm text-muted-foreground">
          {t("games.choiceSort.result.timeUsed", {
            time: formatClock(usedSeconds),
          })}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {missedCount > 0 && (
          <Button type="button" onClick={onReview} className="gap-2">
            <Repeat aria-hidden className="h-4 w-4" />
            {t("games.choiceSort.reviewMistakes")}
          </Button>
        )}
        <Button
          type="button"
          variant={missedCount > 0 ? "outline" : "default"}
          onClick={onPlayAgain}
          className="gap-2"
        >
          <RotateCcw aria-hidden className="h-4 w-4" />
          {t("games.choiceSort.playAgain")}
        </Button>
        {next && (
          <Button type="button" variant="outline" onClick={next.onClick}>
            {next.label}
          </Button>
        )}
      </div>

      <section aria-labelledby="choice-sort-review">
        <h3
          id="choice-sort-review"
          className="mb-2 font-display text-lg font-semibold"
        >
          {t(`games.${i18nKey}.reviewTitle`)}
        </h3>
        <ul className="divide-y rounded-xl border">
          {rows.map(({ id, card, answer, kind }) => (
            <li
              key={id}
              className={cn(
                "flex items-start gap-3 px-3 py-2",
                kind === "WRONG" && "bg-rose-50 dark:bg-rose-950/30",
                kind === "UNSORTED" && "bg-muted/40",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white",
                  kind === "RIGHT" && "bg-emerald-600",
                  kind === "WRONG" && "bg-rose-600",
                  kind === "UNSORTED" && "bg-muted-foreground",
                )}
              >
                {kind === "RIGHT" && <Check aria-hidden className="h-4 w-4" />}
                {kind === "WRONG" && <X aria-hidden className="h-4 w-4" />}
                {kind === "UNSORTED" && (
                  <Minus aria-hidden className="h-4 w-4" />
                )}
                <span className="sr-only">
                  {kind === "RIGHT" && t("games.choiceSort.result.right")}
                  {kind === "WRONG" && t("games.choiceSort.result.wrong")}
                  {kind === "UNSORTED" && t("games.choiceSort.result.unsorted")}
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words">
                  <ItemText
                    kind={sortKind}
                    text={card!.text}
                    choice={answer!.choice}
                    form={answer!.form}
                  />
                  {card!.hint && (
                    <span className="text-sm text-muted-foreground">
                      {" "}
                      ({card!.hint})
                    </span>
                  )}
                  {kind === "WRONG" && (
                    <span className="ml-2 text-sm text-rose-700 dark:text-rose-300">
                      {t("games.choiceSort.result.yourAnswer", {
                        article: choiceLabel(sortKind, other(answer!.choice)),
                      })}
                    </span>
                  )}
                  {kind === "UNSORTED" && (
                    <span className="ml-2 text-sm text-muted-foreground">
                      {t("games.choiceSort.result.unsorted")}
                    </span>
                  )}
                </p>
                {answer!.note && (
                  <p className="break-words text-sm text-muted-foreground">
                    {answer!.note}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
