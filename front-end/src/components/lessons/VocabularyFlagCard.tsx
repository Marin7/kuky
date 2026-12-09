import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LanguageFlag } from "@/components/lessons/LanguageFlag";
import type { VocabularyLanguage } from "@/lib/vocabulary";

/**
 * One hidden translation of a vocabulary word (spec 084): a small card showing the language's flag
 * that turns over, in place, to reveal the translation, and back on the next activation. Same CSS 3D
 * flip as the flip-card blocks (no animation with reduced motion). Its turned state lives only here,
 * so it resets whenever the page is shown again. Never reports to the page's activity completion.
 */
export function VocabularyFlagCard({
  lang,
  word,
  translation,
}: {
  lang: VocabularyLanguage;
  /** The Spanish word, for the accessible name. */
  word: string;
  translation: string;
}) {
  const { t } = useTranslation();
  const [turned, setTurned] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setTurned((v) => !v)}
        aria-pressed={turned}
        aria-label={t(`lessonView.vocabulary.cardLabel.${lang}`, { word })}
        className="group relative h-14 w-32 shrink-0 rounded-lg perspective-[800px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <span
          className={`relative block h-full w-full transition-transform duration-400 transform-3d motion-reduce:transition-none ${
            turned ? "rotate-y-180" : ""
          }`}
        >
          {/* Front: the flag of the language the card translates into. */}
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center rounded-lg border bg-muted/60 shadow-sm backface-hidden group-hover:bg-muted"
          >
            <LanguageFlag lang={lang} />
          </span>
          {/* Back: the translation. */}
          <span
            aria-hidden="true"
            className="absolute inset-0 flex rotate-y-180 items-center justify-center overflow-hidden rounded-lg border-2 border-primary/40 bg-card px-2 text-center text-sm font-medium leading-tight text-card-foreground shadow-sm backface-hidden"
          >
            <span lang={lang} className="break-words">
              {translation}
            </span>
          </span>
        </span>
      </button>
      {/* The revealed translation, read out once the card is turned. */}
      <span className="sr-only" aria-live="polite" lang={lang}>
        {turned ? translation : ""}
      </span>
    </>
  );
}
