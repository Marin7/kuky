import type { CSSProperties, ReactNode } from "react";
import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { LetterState } from "@/lib/letterWheel";
import { cn } from "@/lib/utils";

interface Props {
  letters: string[];
  states: Readonly<Record<string, LetterState>>;
  active: string | null;
  /** Shown in the middle of the ring. */
  children?: ReactNode;
}

const BUBBLE = "clamp(1.6rem, 7.5cqw, 2.4rem)";

/**
 * The letters of a wheel on a circle, starting at the top and going clockwise. A letter is
 * pending (outline), the current one (filled, bigger), right (green + tick) or wrong (red +
 * cross) — never told by colour alone. Not interactive.
 */
export function LetterRing({ letters, states, active, children }: Props) {
  const { t } = useTranslation();
  const n = letters.length;
  return (
    <div className="@container relative mx-auto aspect-square w-[min(100%,26rem)]">
      <ol aria-label={t("games.letterWheel.ringLabel")} className="contents">
        {letters.map((letter, i) => {
          const state = states[letter] ?? "PENDING";
          const isActive = letter === active && state === "PENDING";
          const label = t(
            `games.letterWheel.sr.letterState.${isActive ? "ACTIVE" : state}`,
            { letter },
          );
          const angle = (i * 360) / n;
          const style: CSSProperties = {
            width: BUBBLE,
            height: BUBBLE,
            fontSize: `calc(${BUBBLE} * 0.45)`,
            transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(calc(-50cqw + ${BUBBLE} / 2 + 0.375rem)) rotate(${-angle}deg)`,
          };
          return (
            <li
              key={letter}
              aria-label={label}
              aria-current={isActive ? "step" : undefined}
              style={style}
              className="absolute left-1/2 top-1/2"
            >
              <span
                aria-hidden
                className={cn(
                  "relative flex h-full w-full items-center justify-center rounded-full border-2 font-display font-bold leading-none transition-transform duration-200 motion-reduce:transition-none",
                  isActive
                    ? "scale-110 border-primary bg-primary text-primary-foreground shadow-md ring-4 ring-primary/25"
                    : state === "RIGHT"
                      ? "border-emerald-600 bg-emerald-500 text-white"
                      : state === "WRONG"
                        ? "border-rose-600 bg-rose-500 text-white"
                        : "border-primary/40 bg-card text-foreground",
                )}
              >
                {letter}
                {state === "RIGHT" && (
                  <Check
                    strokeWidth={3.5}
                    className="absolute -bottom-1 -right-1 h-[45%] w-[45%] rounded-full bg-white p-px text-emerald-700"
                  />
                )}
                {state === "WRONG" && (
                  <X
                    strokeWidth={3.5}
                    className="absolute -bottom-1 -right-1 h-[45%] w-[45%] rounded-full bg-white p-px text-rose-700"
                  />
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {children && (
        <div className="absolute inset-[17%] flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
