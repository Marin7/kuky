// Lesson text translations (spec 082): optional Romanian/English versions of a page's title and
// subtitle and of the translatable texts of its blocks. Spanish is always the original. One shape for
// every owner: { ro?: {field: value}, en?: {...} }. Mirrors the server's Translations.java
// (languages, per-field limits) — keep identical. Pure helpers only; no network.
import type { RichTextDoc, RichTextNode } from "@/lib/pageBlocks";

export const TRANSLATION_LANGUAGES = ["ro", "en"] as const;
export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];
/** The language a visitor reads a lesson in. */
export type ContentLanguage = "es" | TranslationLanguage;

/** Native names, shown next to the flags in the language switch. */
export const LANGUAGE_NATIVE_NAMES: Record<ContentLanguage, string> = {
  es: "Español",
  ro: "Română",
  en: "English",
};

/** Every translatable field, across owners (page, text, activity, flip card). */
export interface TranslationFields {
  title?: string;
  description?: string;
  doc?: RichTextDoc;
  prompt?: string;
  explanation?: string;
  label?: string;
  text?: string;
}

export type Translations = Partial<
  Record<TranslationLanguage, TranslationFields>
>;

/** Translated explanations of an activity, returned only with a correct check or a reveal. */
export type ExplanationTranslations = Partial<
  Record<TranslationLanguage, string>
>;

/** Same limits as the Spanish originals (Translations.java). */
export const PAGE_TITLE_TRANSLATION_MAX_LENGTH = 100;
export const PAGE_DESCRIPTION_TRANSLATION_MAX_LENGTH = 300;

/** A picked text: the value to show and the language it is actually in. */
export interface Picked<T> {
  value: T;
  lang: ContentLanguage;
}

function hasText(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (value && typeof value === "object")
    return docHasText(value as RichTextDoc);
  return false;
}

function nodeHasText(node: RichTextNode): boolean {
  if (node.type === "text" && (node.text ?? "").trim() !== "") return true;
  return (node.content ?? []).some(nodeHasText);
}

/** True when the rich-text document holds some non-whitespace text. */
export function docHasText(doc: RichTextDoc | null | undefined): boolean {
  return !!doc && (doc.content ?? []).some(nodeHasText);
}

/**
 * The translation of `field` in `lang` when there is one, else the Spanish original. Spanish is
 * never looked up.
 */
export function pick<K extends keyof TranslationFields>(
  translations: Translations | null | undefined,
  lang: ContentLanguage,
  field: K,
  original: NonNullable<TranslationFields[K]>,
): Picked<NonNullable<TranslationFields[K]>> {
  if (lang !== "es") {
    const value = translations?.[lang]?.[field];
    if (value !== undefined && value !== null && hasText(value)) {
      return { value: value as NonNullable<TranslationFields[K]>, lang };
    }
  }
  return { value: original, lang: "es" };
}

/** A translated explanation in `lang` when there is one, else the Spanish explanation. */
export function pickExplanation(
  translations: ExplanationTranslations | null | undefined,
  lang: ContentLanguage,
  original: string,
): Picked<string> {
  if (lang !== "es") {
    const value = translations?.[lang];
    if (value && value.trim() !== "") return { value, lang };
  }
  return { value: original, lang: "es" };
}

/** The `lang` attribute for a picked text: only set when it is not the page's Spanish. */
export function langAttr(
  lang: ContentLanguage,
): TranslationLanguage | undefined {
  return lang === "es" ? undefined : lang;
}

/** The languages that have at least one non-empty translated field. */
export function filledLanguages(
  translations: Translations | null | undefined,
): TranslationLanguage[] {
  return TRANSLATION_LANGUAGES.filter((lang) => {
    const fields = translations?.[lang];
    return !!fields && Object.values(fields).some(hasText);
  });
}

/** Fields visitors can see on each block type (an activity's explanation is not, before an answer). */
const VISIBLE_FIELDS: Record<string, (keyof TranslationFields)[]> = {
  TEXT: ["doc"],
  FLIP_CARD: ["label", "text"],
  ACTIVITY: ["prompt"],
  FILL_ANSWER: ["prompt"],
  MULTI_BLANK: ["prompt"],
  MATCHING: ["prompt"],
  DRAG_DROP_LINKED: ["prompt"],
};

interface TranslatableBlock {
  type: string;
  translations?: Translations | null;
  children?: TranslatableBlock[];
}

interface TranslatablePage {
  translations?: Translations | null;
  blocks: TranslatableBlock[];
}

function addVisible(
  found: Set<TranslationLanguage>,
  translations: Translations | null | undefined,
  fields: (keyof TranslationFields)[],
) {
  for (const lang of TRANSLATION_LANGUAGES) {
    if (fields.some((f) => hasText(translations?.[lang]?.[f]))) found.add(lang);
  }
}

/**
 * The translation languages a shown page offers: those with at least one non-empty translation among
 * its VISIBLE texts — page title (not on theory lessons, where it is not shown), subtitle, and the
 * text blocks, flip cards and activity prompts at the top level and inside groups. Blocks hidden from
 * visitors are already absent from the lesson data. Empty → no language switch.
 */
export function pageLanguages(
  page: TranslatablePage,
  options: { isTheory?: boolean } = {},
): Set<TranslationLanguage> {
  const found = new Set<TranslationLanguage>();
  addVisible(
    found,
    page.translations,
    options.isTheory ? ["description"] : ["title", "description"],
  );
  const visit = (blocks: TranslatableBlock[]) => {
    for (const block of blocks) {
      const fields = VISIBLE_FIELDS[block.type];
      if (fields) addVisible(found, block.translations, fields);
      if (block.children) visit(block.children);
    }
  };
  visit(page.blocks);
  return found;
}

/**
 * Trims plain values and drops empty values and languages, mirroring the server; `undefined` when
 * nothing is left (the request then carries no translations and the server stores none).
 */
export function cleanTranslations(
  translations: Translations | null | undefined,
): Translations | undefined {
  const result: Translations = {};
  for (const lang of TRANSLATION_LANGUAGES) {
    const fields = translations?.[lang];
    if (!fields) continue;
    const out: TranslationFields = {};
    for (const [key, value] of Object.entries(fields) as [
      keyof TranslationFields,
      TranslationFields[keyof TranslationFields],
    ][]) {
      if (typeof value === "string") {
        if (value.trim() !== "")
          (out as Record<string, unknown>)[key] = value.trim();
      } else if (value && docHasText(value as RichTextDoc)) {
        (out as Record<string, unknown>)[key] = value;
      }
    }
    if (Object.keys(out).length > 0) result[lang] = out;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

/** Removes `fields` from every language (used when their Spanish original is emptied). */
export function withoutFields(
  translations: Translations | null | undefined,
  fields: (keyof TranslationFields)[],
): Translations | undefined {
  if (!translations) return undefined;
  const result: Translations = {};
  for (const lang of TRANSLATION_LANGUAGES) {
    const values = translations[lang];
    if (!values) continue;
    const copy: TranslationFields = { ...values };
    for (const f of fields) delete copy[f];
    result[lang] = copy;
  }
  return cleanTranslations(result);
}

/** True when some language has a non-empty translation of `field`. */
export function hasFieldTranslation(
  translations: Translations | null | undefined,
  field: keyof TranslationFields,
): boolean {
  return TRANSLATION_LANGUAGES.some((lang) =>
    hasText(translations?.[lang]?.[field]),
  );
}

/** Stable comparison for dirty checks. */
export function sameTranslations(
  a: Translations | null | undefined,
  b: Translations | null | undefined,
): boolean {
  return (
    JSON.stringify(cleanTranslations(a) ?? null) ===
    JSON.stringify(cleanTranslations(b) ?? null)
  );
}

/**
 * The explanation translations to show with a right answer: those the server sent with the result,
 * else the block's own (admin content in the builder and draft preview, where checks are local —
 * public block translations never hold an explanation).
 */
export function explanationTranslationsFor(
  fromResult: ExplanationTranslations | null | undefined,
  blockTranslations: Translations | null | undefined,
): ExplanationTranslations | undefined {
  if (fromResult) return fromResult;
  const out: ExplanationTranslations = {};
  for (const lang of TRANSLATION_LANGUAGES) {
    const value = blockTranslations?.[lang]?.explanation;
    if (value && value.trim() !== "") out[lang] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * The translations an editor saves: cleaned, without the fields whose Spanish original (given in
 * `originals`, keyed by field) is empty — a translation needs an original.
 */
export function translationsToSave(
  translations: Translations | null | undefined,
  originals: Partial<Record<keyof TranslationFields, unknown>>,
): Translations | undefined {
  const emptied = (
    Object.keys(originals) as (keyof TranslationFields)[]
  ).filter((field) => !hasText(originals[field]));
  return withoutFields(translations, emptied);
}

/** An editor's saved content plus its translations, sent inside the request content (spec 082). */
export type WithTranslations<T> = T & { translations?: Translations };
