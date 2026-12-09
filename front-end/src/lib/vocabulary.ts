// Page vocabulary (spec 084): an ordered list of Spanish words or short expressions per lesson page,
// each with an optional Romanian and English translation (at least one). Learners reveal a translation
// by turning a flag card; the teacher edits the list in the page builder.
//
// The limits and the cleaning/key rules mirror `Vocabulary.java` on the back end — keep them identical.

export const VOCABULARY_MAX_WORDS = 20;
export const VOCABULARY_TEXT_MAX = 60;

/** The languages a word can be translated into, in the order their cards are shown. */
export const VOCABULARY_LANGUAGES = ["ro", "en"] as const;
export type VocabularyLanguage = (typeof VOCABULARY_LANGUAGES)[number];

/** One word; `ro`/`en` are "" when there is no translation in that language. */
export interface VocabularyWord {
  id: string;
  es: string;
  ro: string;
  en: string;
}

/** Trims, collapses inner whitespace runs to one space and drops control characters. */
export function cleanVocabularyText(text: string | null | undefined): string {
  return (text ?? "")
    .replace(/\p{Cc}/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** Comparison key for duplicate Spanish words: cleaned and lower-cased; accents count. */
export function vocabularyKey(es: string): string {
  return cleanVocabularyText(es).toLowerCase();
}

export type VocabularyWordError =
  | "esRequired"
  | "translationRequired"
  | "tooLong"
  | "duplicate";

/**
 * The first rule `word` breaks, or null when it can be saved. `others` are the other saved words of
 * the page (for the duplicate check).
 */
export function validateVocabularyWord(
  word: Pick<VocabularyWord, "es" | "ro" | "en">,
  others: Pick<VocabularyWord, "es">[],
): VocabularyWordError | null {
  const es = cleanVocabularyText(word.es);
  const ro = cleanVocabularyText(word.ro);
  const en = cleanVocabularyText(word.en);
  if (!es) return "esRequired";
  if (
    es.length > VOCABULARY_TEXT_MAX ||
    ro.length > VOCABULARY_TEXT_MAX ||
    en.length > VOCABULARY_TEXT_MAX
  ) {
    return "tooLong";
  }
  if (!ro && !en) return "translationRequired";
  const key = vocabularyKey(es);
  if (others.some((o) => vocabularyKey(o.es) === key)) return "duplicate";
  return null;
}
