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
 */
export function VocabularySection({ words }: { words: VocabularyWord[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (words.length === 0) return null;

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="mt-5 border-t pt-3"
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
