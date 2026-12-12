import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { VocabularyWordRow } from "@/components/lessons/VocabularyWordRow";
import type { VocabularyWord } from "@/lib/vocabulary";

/**
 * A lesson page's vocabulary (spec 084), shown after its content: a "Vocabulario (N)" toggle that
 * starts closed and opens the word list. Renders nothing for a page without words. Rendered inside the
 * per-page subtree, so it closes again (and every card turns back) on every page visit.
 *
 * `placement` "inline" (default) sits below the page content, separated by a rule; "aside" is the
 * bare list for the right-hand column the lesson page shows on wide screens (its frame comes from
 * `VocabularyAside`). `className` adds to either (e.g. hiding the inline copy on wide screens).
 */
export function VocabularySection({
  words,
  placement = "inline",
  className = "",
}: {
  words: VocabularyWord[];
  placement?: "inline" | "aside";
  className?: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (words.length === 0) return null;

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className={`${placement === "inline" ? "mt-5 border-t pt-3" : ""} ${className}`}
    >
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 rounded-md px-1 py-1.5 text-left font-display text-base font-semibold hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        {t("lessonView.vocabulary.toggle", { count: words.length })}
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${
            open ? "rotate-180" : ""
          }`}
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-1 divide-y">
          {words.map((word) => (
            <VocabularyWordRow key={word.id} word={word} />
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * A page's vocabulary as a box in the space right of the centred page, shown only on wide screens
 * (`xl` and up) and sticky while the page scrolls, its top in line with the lesson title; below
 * `xl` the page shows the inline section instead (`VocabularySection` with `className="xl:hidden"`).
 * Placed in the third column of `LESSON_VOCABULARY_GRID` / `PREVIEW_VOCABULARY_GRID`, at most 20rem
 * wide. In a narrow column a word's flag cards stack under each other; from ~1500px they sit side
 * by side. Renders nothing without words.
 */
export function VocabularyAside({
  words,
  className = "",
}: {
  words: VocabularyWord[];
  className?: string;
}) {
  if (words.length === 0) return null;
  return (
    <aside
      className={`hidden rounded-lg border bg-card p-3 xl:sticky xl:top-3 xl:mx-4 xl:block xl:max-w-80 ${className}`}
    >
      <VocabularySection words={words} placement="aside" />
    </aside>
  );
}

/*
 * Three-column frame for a page with vocabulary, from `xl` up: two equal side columns (each at least
 * 14rem) around the page column (its usual max width), the vocabulary box in the right one. The
 * page is always exactly centred; when the screen is too narrow for both 14rem sides, the page
 * column gets narrower instead of moving. The page column goes in `xl:col-start-2`, the box in
 * `xl:col-start-3`.
 */
/** Lesson page: the page column is `max-w-4xl` (56rem). */
export const LESSON_VOCABULARY_GRID =
  "xl:grid xl:grid-cols-[minmax(14rem,1fr)_minmax(0,56rem)_minmax(14rem,1fr)] xl:items-start";
/**
 * Spec 085, slide pages only: the middle track is as wide as a full-size slide (1280 px + the column's
 * 3rem padding), so the slide can grow into the space between the side columns. Only used when the
 * outline or the vocabulary is shown; without side columns the slide column is simply full width.
 */
export const SLIDE_VOCABULARY_GRID =
  "xl:grid xl:grid-cols-[minmax(14rem,1fr)_minmax(0,calc(1280px+3rem))_minmax(14rem,1fr)] xl:items-start";
/** Teacher preview: the page column is `max-w-3xl` (48rem). */
export const PREVIEW_VOCABULARY_GRID =
  "xl:grid xl:grid-cols-[minmax(14rem,1fr)_minmax(0,48rem)_minmax(14rem,1fr)] xl:items-start";
