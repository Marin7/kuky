import { useTranslation } from "react-i18next";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { VocabularyWordRow } from "@/components/lessons/VocabularyWordRow";
import type { VocabularyWord } from "@/lib/vocabulary";

/**
 * Spec 085: a slide page's vocabulary on screens without the side column (below `xl`). A
 * "Vocabulario (N)" button in the bottom bar opens the word list in a panel sliding up from the
 * bottom over the slide, so the slide itself never has to scroll. The Sheet traps focus, closes with
 * Escape, the close button or a tap outside, and gives focus back to the button. It starts closed and
 * is keyed by page by its caller, so every page visit starts closed. Nothing for a page without words.
 */
export function VocabularySheetToggle({
  words,
  className = "",
}: {
  words: VocabularyWord[];
  className?: string;
}) {
  const { t } = useTranslation();
  if (words.length === 0) return null;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className={className}>
          <BookOpen className="size-4" aria-hidden />
          {t("lessonView.vocabulary.toggle", { count: words.length })}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        closeLabel={t("lessonView.vocabulary.sheetClose")}
        className="max-h-[70dvh] overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle>{t("lessonView.vocabulary.sheetTitle")}</SheetTitle>
        </SheetHeader>
        <ul className="mx-auto mt-2 w-full max-w-2xl divide-y">
          {words.map((word) => (
            <VocabularyWordRow key={word.id} word={word} />
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
