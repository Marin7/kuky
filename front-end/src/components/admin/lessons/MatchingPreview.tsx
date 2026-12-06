import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  matchingActions,
  type MatchingContent,
  type MatchingPublicContent,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { MatchingBlockView } from "@/components/lessons/MatchingBlockView";
import { MatchingProvider } from "@/components/lessons/MatchingContext";
import {
  MatchingItem,
  type MatchingItemBlock,
} from "@/components/lessons/MatchingItem";

interface Props {
  activityId: string;
  content: MatchingContent;
  /** The linked items that still exist, by block id. */
  items: Map<string, MatchingItemBlock>;
}

/**
 * Try-it preview of a matching activity in the builder: the linked items gathered in two compact
 * columns, with a local check against the teacher's own pairs (no request is made).
 */
export function MatchingPreview({ activityId, content, items }: Props) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  const left = content.leftIds.filter((id) => items.has(id));
  const right = content.rightIds.filter((id) => items.has(id));
  const local: MatchingPublicContent & MatchingContent = {
    ...content,
    leftIds: left,
    rightIds: right,
  };
  const actions = matchingActions(activityId, local);
  const column = (ids: string[], side: "LEFT" | "RIGHT") => (
    <div className="space-y-3">
      {ids.map((id) => (
        <MatchingItem
          key={id}
          activityId={activityId}
          blockId={id}
          side={side}
          block={items.get(id) as MatchingItemBlock}
        />
      ))}
    </div>
  );
  return (
    <MatchingProvider key={run}>
      <div className="space-y-2">
        <MatchingBlockView
          activityId={activityId}
          content={local}
          check={actions.check}
          reveal={actions.reveal}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {column(left, "LEFT")}
          {column(right, "RIGHT")}
        </div>
        <div className="flex justify-center">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setRun((n) => n + 1)}
          >
            {t("pageBlocks.matchingReset")}
          </Button>
        </div>
      </div>
    </MatchingProvider>
  );
}
