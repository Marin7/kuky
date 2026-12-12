import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { PageBlock, SortBlock, SortContent } from "@/lib/pageBlocks";
import { localSortShuffle } from "@/lib/sortActivity";
import { Button } from "@/components/ui/button";
import { SortBlockView } from "@/components/lessons/SortBlockView";
import { SortProvider } from "@/components/lessons/SortContext";
import { SortItem } from "@/components/lessons/SortItem";

interface Props {
  activityId: string;
  content: SortContent;
  /** The linked items that still exist, by block id. */
  items: Map<string, PageBlock>;
}

/**
 * Try-it preview of a sort activity in the builder (spec 086, FR-013): the linked items gathered in
 * one compact numbered row, shuffled, with a local check against the teacher's own order (no request
 * is made). Reiniciar reshuffles. The in-place behaviour is what Vista previa shows.
 */
export function SortPreview({ activityId, content, items }: Props) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  const correct = content.itemIds.filter((id) => items.has(id));
  const correctKey = correct.join(",");
  const blocks = useMemo<PageBlock[]>(() => {
    const ids = correctKey === "" ? [] : correctKey.split(",");
    const slotIds = localSortShuffle(ids, items);
    const sort: SortBlock = {
      id: activityId,
      type: "SORT",
      row: 1,
      content: { ...content, itemIds: ids, slotIds },
    };
    return [sort, ...ids.map((id) => items.get(id) as PageBlock)];
    // A new run (Reiniciar) or a different list reshuffles; content edits alone do not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityId, correctKey, run]);
  const sort = blocks[0] as SortBlock;
  return (
    <SortProvider key={run} blocks={blocks} standalone>
      <div className="space-y-2">
        <SortBlockView activityId={activityId} content={sort.content} />
        <div className="flex flex-wrap items-start justify-center gap-4">
          {(sort.content.slotIds ?? []).map((id) => (
            <div key={id} className="max-w-[45%]">
              <SortItem activityId={activityId} slotBlockId={id} />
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
    </SortProvider>
  );
}
