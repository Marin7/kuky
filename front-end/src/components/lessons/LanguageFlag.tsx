import type { VocabularyLanguage } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

/**
 * The flag of a vocabulary translation language (spec 084): Romania for Romanian and the United
 * States for English. Drawn as inline SVG rather than emoji, because Windows browsers show flag emoji
 * as two letters. Decorative only — the card that shows it carries an accessible name with the
 * language.
 */
export function LanguageFlag({
  lang,
  className,
}: {
  lang: VocabularyLanguage;
  className?: string;
}) {
  return lang === "ro" ? (
    <RomaniaFlag className={className} />
  ) : (
    <UnitedStatesFlag className={className} />
  );
}

const FLAG_CLASSES =
  "h-8 w-12 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10";

function RomaniaFlag({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 3 2"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
      className={cn(FLAG_CLASSES, className)}
    >
      <rect width="1" height="2" x="0" fill="#002B7F" />
      <rect width="1" height="2" x="1" fill="#FCD116" />
      <rect width="1" height="2" x="2" fill="#CE1126" />
    </svg>
  );
}

// 13 stripes on a 26-unit-high field; the canton covers the top 7 stripes (14 units).
const STRIPES = Array.from({ length: 13 }, (_, i) => i);
const STAR_ROWS = [2.2, 5.3, 8.4, 11.5];
const STAR_COLUMNS = [2.6, 6.5, 10.4, 14.3, 18.2];

function UnitedStatesFlag({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 39 26"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
      className={cn(FLAG_CLASSES, className)}
    >
      {STRIPES.map((i) => (
        <rect
          key={i}
          x="0"
          y={i * 2}
          width="39"
          height="2"
          fill={i % 2 === 0 ? "#B22234" : "#FFFFFF"}
        />
      ))}
      <rect x="0" y="0" width="20.8" height="14" fill="#3C3B6E" />
      {/* Simplified stars: a grid of small white dots, legible at card size. */}
      {STAR_ROWS.flatMap((cy) =>
        STAR_COLUMNS.map((cx) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.75" fill="#FFFFFF" />
        )),
      )}
    </svg>
  );
}
