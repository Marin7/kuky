import { useTranslation } from "react-i18next";
import { isFlipCardComplete, type FlipCardContent } from "@/lib/pageBlocks";
import { FlipCardBlockView } from "@/components/lessons/FlipCardBlockView";

/**
 * A flip card in the page builder's block list (spec 080): the card itself (it turns on click, as
 * visitors will see it), or — while its back is still empty — an "Incompleta" note, since such a
 * card is not shown to visitors and does not gate Continuar.
 */
export function FlipCardBlockCard({
  id,
  content,
}: {
  id: string;
  content: FlipCardContent;
}) {
  const { t } = useTranslation();
  if (isFlipCardComplete(content)) {
    return <FlipCardBlockView id={id} content={content} />;
  }
  return (
    <p className="flex flex-wrap items-center gap-2 py-2 text-sm text-muted-foreground">
      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
        {t("pageBlocks.flipCardIncomplete")}
      </span>
      {t("pageBlocks.flipCardIncompleteHint")}
    </p>
  );
}
