import type { ContentLanguage } from "@/lib/translations";
import { cn } from "@/lib/utils";

/**
 * A small flag for a lesson text language (spec 082): Spain for Spanish, Romania for Romanian and the
 * United Kingdom for English. Drawn as inline SVG rather than emoji, because Windows browsers show flag
 * emoji as two letters. Decorative only — the language name always sits next to it (or in the label).
 */
export function LanguageFlag({
  lang,
  className,
}: {
  lang: ContentLanguage;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 60 40"
      aria-hidden="true"
      focusable="false"
      className={cn(
        "h-4 w-6 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10",
        className,
      )}
    >
      {lang === "es" && <SpainFlag />}
      {lang === "ro" && <RomaniaFlag />}
      {lang === "en" && <UnitedKingdomFlag />}
    </svg>
  );
}

/** Red–yellow–red horizontal bands, 1:2:1 (no coat of arms at this size). */
function SpainFlag() {
  return (
    <>
      <rect width="60" height="40" fill="#AA151B" />
      <rect y="10" width="60" height="20" fill="#F1BF00" />
    </>
  );
}

/** Blue–yellow–red vertical bands. */
function RomaniaFlag() {
  return (
    <>
      <rect width="20" height="40" fill="#002B7F" />
      <rect x="20" width="20" height="40" fill="#FCD116" />
      <rect x="40" width="20" height="40" fill="#CE1126" />
    </>
  );
}

/** A simplified Union Jack. */
function UnitedKingdomFlag() {
  return (
    <>
      <clipPath id="kuky-uk-flag">
        <rect width="60" height="40" />
      </clipPath>
      <g clipPath="url(#kuky-uk-flag)">
        <rect width="60" height="40" fill="#012169" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" strokeWidth="8" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="3" />
        <path d="M30,0 V40 M0,20 H60" stroke="#FFFFFF" strokeWidth="12" />
        <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="7" />
      </g>
    </>
  );
}
