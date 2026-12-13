import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  FindErrorsBlock,
  FindErrorsContent,
  PageBlock,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { FindErrorsBlockView } from "@/components/lessons/FindErrorsBlockView";
import { FindErrorsProvider } from "@/components/lessons/FindErrorsContext";
import {
  FindErrorsItem,
  type FindErrorsItemBlock,
} from "@/components/lessons/FindErrorsItem";

interface Props {
  activityId: string;
  content: FindErrorsContent;
  /** The linked items that still exist, in page reading order. */
  items: PageBlock[];
}

/**
 * Try-it preview of a find-the-errors activity in the builder (spec 089): the linked items gathered in one
 * compact row, in reading order, with a local check against the teacher's own marks (no request is made).
 * Reiniciar starts over. The in-place behaviour is what Vista previa shows.
 */
export function FindErrorsPreview({ activityId, content, items }: Props) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  const itemIds = items.map((b) => b.id);
  const errorCount = content.items.filter(
    (i) => i.wrong && itemIds.includes(i.id),
  ).length;
  const block = useMemo<FindErrorsBlock>(
    () => ({
      id: activityId,
      type: "FIND_ERRORS",
      row: 1,
      content: { ...content, itemIds, errorCount },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activityId, JSON.stringify(content), itemIds.join(","), errorCount],
  );
  return (
    <FindErrorsProvider key={run} blocks={[block]}>
      <div className="space-y-2">
        <FindErrorsBlockView activityId={activityId} content={block.content} />
        <div className="flex flex-wrap items-start justify-center gap-4">
          {items.map((b) => (
            <div key={b.id} className="max-w-[45%]">
              <FindErrorsItem
                activityId={activityId}
                blockId={b.id}
                block={b as FindErrorsItemBlock}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-center">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setRun((n) => n + 1)}
          >
            {t("pageBlocks.sortReset")}
          </Button>
        </div>
      </div>
    </FindErrorsProvider>
  );
}
