import { useEffect } from "react";
import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { KEYBOARD_ROWS, keyToLetter } from "@/lib/guessWord";
import { cn } from "@/lib/utils";

interface Props {
  /** Letters already tried, with whether they were in the word. */
  tried: { letter: string; correct: boolean }[];
  /** Letters sent but not answered yet. */
  pending: string[];
  disabled: boolean;
  onLetter: (letter: string) => void;
}

/** The Spanish letter keyboard (Ñ after L); also listens to the physical keyboard. */
export function LetterKeyboard({ tried, pending, disabled, onLetter }: Props) {
  const { t } = useTranslation();

  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      )
        return;
      const letter = keyToLetter(e.key);
      if (!letter) return;
      e.preventDefault();
      onLetter(letter);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [disabled, onLetter]);

  return (
    <div
      role="group"
      aria-label={t("games.guessWord.keyboard")}
      className="flex flex-col items-center gap-1.5 sm:gap-2"
    >
      {KEYBOARD_ROWS.map((row) => (
        <div key={row} className="flex w-full justify-center gap-1 sm:gap-1.5">
          {[...row].map((letter) => {
            const result = tried.find((x) => x.letter === letter);
            const isPending = pending.includes(letter);
            const used = !!result || isPending;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => onLetter(letter)}
                disabled={disabled || used}
                aria-label={t("games.guessWord.key", { letter })}
                aria-pressed={used}
                className={cn(
                  "relative flex h-11 min-w-0 max-w-11 flex-1 items-center justify-center rounded-md border font-display text-base font-semibold shadow-sm transition-colors sm:h-12 sm:max-w-12 sm:text-lg",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  !used &&
                    "border-border bg-card hover:bg-accent/40 active:translate-y-px disabled:opacity-60",
                  result?.correct &&
                    "border-emerald-500 bg-emerald-500 text-white",
                  result &&
                    !result.correct &&
                    "border-rose-300 bg-rose-100 text-rose-600 line-through dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300",
                  isPending &&
                    !result &&
                    "border-border bg-muted text-muted-foreground",
                )}
              >
                {letter}
                {result?.correct && (
                  <Check
                    aria-hidden
                    className="absolute right-0.5 top-0.5 h-3 w-3"
                  />
                )}
                {result && !result.correct && (
                  <X
                    aria-hidden
                    className="absolute right-0.5 top-0.5 h-3 w-3"
                  />
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
