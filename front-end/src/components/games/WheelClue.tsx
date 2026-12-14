import { useTranslation } from "react-i18next";
import type { CloseKind, WheelClue as Clue } from "@/lib/letterWheel";
import { cn } from "@/lib/utils";

interface Props {
  clue: Clue;
  /** The right word, shown for a while after a wrong answer — or after a close one ("¡Casi!"). */
  revealedWord?: string | null;
  /** Set when the answer counted but was only close: shows "¡Casi!" in the "right" colours. */
  close?: CloseKind | null;
  /** "center": inside the ring (no frame); "panel": a tinted box under it. */
  variant?: "center" | "panel";
}

/** The current letter, its hint ("Empieza por X" / "Contiene la X") and its clue. */
export function WheelClue({
  clue,
  revealedWord,
  close,
  variant = "panel",
}: Props) {
  const { t } = useTranslation();
  const revealing = !!revealedWord;
  const casi = revealing && !!close;
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center gap-2 text-center",
        variant === "panel" &&
          (casi
            ? "rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100"
            : revealing
              ? "rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-100"
              : "rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100"),
        variant === "center" && "max-h-full overflow-y-auto px-1",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-2xl font-bold text-white shadow-sm",
          casi ? "bg-emerald-600" : revealing ? "bg-rose-500" : "bg-primary",
        )}
      >
        {clue.letter}
      </span>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t(`games.letterWheel.hint.${clue.mode}`, { letter: clue.letter })}
      </p>
      {casi ? (
        <>
          <p className="break-words text-base">
            {t("games.letterWheel.close")}{" "}
            <strong className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-300">
              {revealedWord}
            </strong>
          </p>
          <p className="text-xs text-muted-foreground">
            {t(`games.letterWheel.close${close}`)}
          </p>
        </>
      ) : revealing ? (
        <p className="break-words text-base">
          {t("games.letterWheel.revealed")}{" "}
          <strong className="font-display text-lg font-bold text-rose-700 dark:text-rose-300">
            {revealedWord}
          </strong>
        </p>
      ) : (
        <p
          className={cn(
            "break-words leading-snug",
            variant === "center" ? "text-sm sm:text-base" : "text-base",
          )}
        >
          {clue.clue}
        </p>
      )}
    </div>
  );
}
