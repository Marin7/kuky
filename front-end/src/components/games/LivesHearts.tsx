import { Heart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** The lives of a round as hearts: filled while left, grey once lost (the newest one shakes). */
export function LivesHearts({
  livesLeft,
  max,
}: {
  livesLeft: number;
  max: number;
}) {
  const { t } = useTranslation();
  return (
    <div
      className="flex items-center gap-1"
      role="img"
      aria-label={t("games.guessWord.lives", { count: livesLeft, max })}
    >
      {Array.from({ length: max }, (_, i) => {
        const alive = i < livesLeft;
        return (
          <Heart
            // Re-mount the newest lost heart so its shake plays once.
            key={alive ? `alive-${i}` : `lost-${i}-${livesLeft}`}
            aria-hidden
            className={cn(
              "h-5 w-5 sm:h-6 sm:w-6 transition-colors",
              alive
                ? "fill-rose-500 text-rose-500"
                : "fill-transparent text-muted-foreground/40",
              !alive && i === livesLeft && "motion-safe:animate-guess-shake",
            )}
          />
        );
      })}
    </div>
  );
}
