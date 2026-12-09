import { VocabularyFlagCard } from "@/components/lessons/VocabularyFlagCard";
import { VOCABULARY_LANGUAGES, type VocabularyWord } from "@/lib/vocabulary";

/**
 * One vocabulary word (spec 084): the Spanish word, always visible, then one flag card per language
 * it has a translation in — Romanian first, then English. Each language keeps its own column (an
 * empty slot stands in for a missing translation), so the Romanian and the US cards line up from
 * word to word; on narrow screens the cards wrap below the word, still in their columns.
 */
export function VocabularyWordRow({ word }: { word: VocabularyWord }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
      <span
        lang="es"
        className="min-w-0 flex-1 basis-40 font-medium break-words"
      >
        {word.es}
      </span>
      <span className="flex flex-wrap gap-2">
        {VOCABULARY_LANGUAGES.map((lang) =>
          word[lang].trim() ? (
            <VocabularyFlagCard
              key={lang}
              lang={lang}
              word={word.es}
              translation={word[lang]}
            />
          ) : (
            <span
              key={lang}
              aria-hidden="true"
              className="h-14 w-32 shrink-0"
            />
          ),
        )}
      </span>
    </li>
  );
}
