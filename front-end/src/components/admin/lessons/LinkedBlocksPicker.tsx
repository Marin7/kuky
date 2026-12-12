import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Link2Off, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

/** A block of the page the picker can link: its label and the activity it already belongs to, if any. */
export interface LinkableBlock {
  id: string;
  label: string;
  /** The activity (of any kind) the block is already linked to (saved), if any. */
  activityId?: string;
}

interface Props {
  /** The activity being edited. */
  activityId: string;
  title: string;
  emptyText: string;
  availableTitle: string;
  /** Every block of the right type on the page (top level and inside groups). */
  options: LinkableBlock[];
  /** The linked ids, in order. */
  selectedIds: string[];
  max: number;
  /** Shows each linked block's 1-based position (a sort activity's correct order, spec 086). */
  numbered?: boolean;
  onChange: (next: string[]) => void;
}

/**
 * Picks which existing blocks of one kind are linked to a linked drag-and-drop activity (spec 075):
 * link, unlink and reorder. A block linked to another activity (of any kind) is not offered.
 */
export function LinkedBlocksPicker({
  activityId,
  title,
  emptyText,
  availableTitle,
  options,
  selectedIds,
  max,
  numbered = false,
  onChange,
}: Props) {
  const { t } = useTranslation();
  const byId = new Map(options.map((o) => [o.id, o]));
  const linked = selectedIds
    .map((id) => byId.get(id))
    .filter((o): o is LinkableBlock => o !== undefined);
  const available = options.filter(
    (o) =>
      !selectedIds.includes(o.id) &&
      (o.activityId === undefined || o.activityId === activityId),
  );
  const full = selectedIds.length >= max;
  const nameOf = (o: LinkableBlock) =>
    o.label.trim() !== "" ? o.label : t("pageBlocks.linkedDragDropNoLabel");

  const move = (index: number, delta: number) => {
    const next = [...selectedIds];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <p className="text-sm font-medium">{title}</p>
        {linked.length === 0 && (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        )}
        {linked.map((o, i) => (
          <div
            key={o.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card p-2"
          >
            <span className="min-w-0 truncate text-sm">
              {numbered && (
                <span className="mr-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1 text-xs font-semibold">
                  {i + 1}
                </span>
              )}
              {nameOf(o)}
            </span>
            <div className="flex gap-1">
              {i > 0 && (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  aria-label={t("pageBlocks.linkedDragDropMoveUp")}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
              )}
              {i < linked.length - 1 && (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  aria-label={t("pageBlocks.linkedDragDropMoveDown")}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
              )}
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-8 w-8"
                aria-label={t("pageBlocks.linkedDragDropUnlink")}
                title={t("pageBlocks.linkedDragDropUnlink")}
                onClick={() =>
                  onChange(selectedIds.filter((id) => id !== o.id))
                }
              >
                <Link2Off className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{availableTitle}</p>
        {available.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t("pageBlocks.linkedDragDropNoAvailable")}
          </p>
        )}
        {full && available.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("pageBlocks.linkedDragDropFull", { max })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {available.map((o) => (
            <Button
              key={o.id}
              type="button"
              size="sm"
              variant="outline"
              disabled={full}
              onClick={() => onChange([...selectedIds, o.id])}
            >
              <Plus className="mr-1 h-3 w-3" />
              {nameOf(o)}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
