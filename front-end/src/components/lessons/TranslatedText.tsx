import {
  langAttr,
  pick,
  pickExplanation,
  type ExplanationTranslations,
  type Translations,
} from "@/lib/translations";
import type { RichTextDoc } from "@/lib/pageBlocks";
import { useContentLanguage } from "./LessonLanguageContext";
import { RichTextDocument } from "./RichTextDocument";

type PlainField =
  | "title"
  | "description"
  | "prompt"
  | "explanation"
  | "label"
  | "text";

/**
 * A plain lesson text in the language the visitor reads the lesson in (spec 082): the translation when
 * there is one, else the Spanish original. A translated text carries its `lang` for assistive
 * technologies. Outside a LessonLanguageProvider (the builder) it is always the original.
 */
export function TranslatedText({
  translations,
  field,
  original,
}: {
  translations: Translations | null | undefined;
  field: PlainField;
  original: string;
}) {
  const lang = useContentLanguage();
  const picked = pick(translations, lang, field, original);
  return <span lang={langAttr(picked.lang)}>{picked.value}</span>;
}

/** An activity explanation, from the translations that came with the correct check or reveal. */
export function TranslatedExplanation({
  translations,
  original,
}: {
  translations: ExplanationTranslations | null | undefined;
  original: string;
}) {
  const lang = useContentLanguage();
  const picked = pickExplanation(translations, lang, original);
  return <span lang={langAttr(picked.lang)}>{picked.value}</span>;
}

/** A text block's document in the visitor's lesson language (its `doc` translation), else the original. */
export function TranslatedRichText({
  translations,
  doc,
}: {
  translations: Translations | null | undefined;
  doc: RichTextDoc;
}) {
  const lang = useContentLanguage();
  const picked = pick(translations, lang, "doc", doc);
  return <RichTextDocument doc={picked.value} lang={langAttr(picked.lang)} />;
}
