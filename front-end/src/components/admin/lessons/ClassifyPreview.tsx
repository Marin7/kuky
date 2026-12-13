import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  ClassifyBlock,
  ClassifyContent,
  PageBlock,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { ClassifyBlockView } from "@/components/lessons/ClassifyBlockView";
import { ClassifyCategoryFrame } from "@/components/lessons/ClassifyCategoryFrame";
import { ClassifyProvider } from "@/components/lessons/ClassifyContext";
import { ClassifyItem } from "@/components/lessons/ClassifyItem";

interface Props {
  activityId: string;
  content: ClassifyContent;
  /** The existing categories in display order, with their names. */
  categories: { id: string; name: string }[];
  /** The existing items in page reading order. */
  items: PageBlock[];
}

/**
 * Try-it preview of a classify activity in the builder (spec 087): the categories as small labelled frames
 * and the linked items in one compact row, with a local check against the teacher's own categories (no
 * request is made). Reiniciar starts over. The in-place behaviour is what Vista previa shows.
 */
export function ClassifyPreview({
  activityId,
  content,
  categories,
  items,
}: Props) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  const itemIds = items.map((b) => b.id);
  const categoryIds = categories.map((c) => c.id);
  const blocks = useMemo<PageBlock[]>(() => {
    const classify: ClassifyBlock = {
      id: activityId,
      type: "CLASSIFY",
      row: 1,
      content: { ...content, itemIds, categoryIds },
    };
    return [classify, ...items];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityId, content, itemIds.join(","), categoryIds.join(",")]);
  const names = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const shown = blocks[0] as ClassifyBlock;
  return (
    <ClassifyProvider
      key={run}
      blocks={blocks}
      categoryNames={names}
      standalone
    >
      <div className="space-y-3">
        <ClassifyBlockView activityId={activityId} content={shown.content} />
        <div className="flex flex-wrap items-start justify-center gap-3">
          {itemIds.map((id) => (
            <div key={id} className="max-w-[45%]">
              <ClassifyItem activityId={activityId} blockId={id} />
            </div>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {categoryIds.map((id) => (
            <ClassifyCategoryFrame
              key={id}
              activityId={activityId}
              categoryId={id}
              compact
            />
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
    </ClassifyProvider>
  );
}
