import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Link2Off, Plus } from "lucide-react";
import { ACTIVITY_MAX_ANSWERS } from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";

/** A button block of the page, as the picker sees it. */
export interface PageButtonOption {
  id: string;
  label: string;
  /** The activity it is already an answer of (saved), if any. */
  activityId?: string;
}

interface Props {
  /** The activity being edited. */
  activityId: string;
  /** Every button of the page (top level and inside groups). */
  buttons: PageButtonOption[];
  answerIds: string[];
  correctButtonId: string | null;
  onChange: (next: {
    answerIds: string[];
    correctButtonId: string | null;
  }) => void;
}

/**
 * Picks which existing buttons of the page are an activity's answers (spec 074): link, unlink,
 * reorder and mark the correct one. A button linked to another activity is not offered.
 */
export function ActivityAnswersPicker({
  activityId,
  buttons,
  answerIds,
  correctButtonId,
  onChange,
}: Props) {
  const { t } = useTranslation();
  const byId = new Map(buttons.map((b) => [b.id, b]));
  const linked = answerIds
    .map((id) => byId.get(id))
    .filter((b): b is PageButtonOption => b !== undefined);
  const available = buttons.filter(
    (b) =>
      !answerIds.includes(b.id) &&
      (b.activityId === undefined || b.activityId === activityId),
  );
  const full = answerIds.length >= ACTIVITY_MAX_ANSWERS;

  const move = (index: number, delta: number) => {
    const next = [...answerIds];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange({ answerIds: next, correctButtonId });
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <p className="text-sm font-medium">
          {t("pageBlocks.activityLinkedTitle", {
            count: linked.length,
            max: ACTIVITY_MAX_ANSWERS,
          })}
        </p>
        {linked.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t("pageBlocks.activityNoLinked")}
          </p>
        )}
        {linked.map((b, i) => (
          <div
            key={b.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card p-2"
          >
            <label className="flex min-w-0 items-center gap-2 text-sm">
              <input
                type="radio"
                name={`correct-${activityId}`}
                checked={correctButtonId === b.id}
                onChange={() => onChange({ answerIds, correctButtonId: b.id })}
                className="h-4 w-4 accent-primary"
              />
              <span className="truncate">{b.label}</span>
              {correctButtonId === b.id && (
                <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-semibold uppercase text-green-800 dark:bg-green-950 dark:text-green-200">
                  {t("pageBlocks.activityCorrectTag")}
                </span>
              )}
            </label>
            <div className="flex gap-1">
              {i > 0 && (
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  aria-label={t("pageBlocks.moveUp")}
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
                  aria-label={t("pageBlocks.moveDown")}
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
                aria-label={t("pageBlocks.activityUnlink")}
                title={t("pageBlocks.activityUnlink")}
                onClick={() =>
                  onChange({
                    answerIds: answerIds.filter((id) => id !== b.id),
                    correctButtonId:
                      correctButtonId === b.id ? null : correctButtonId,
                  })
                }
              >
                <Link2Off className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">
          {t("pageBlocks.activityAvailableTitle")}
        </p>
        {available.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t("pageBlocks.activityNoAvailable")}
          </p>
        )}
        {full && available.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("pageBlocks.activityFull", { max: ACTIVITY_MAX_ANSWERS })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {available.map((b) => (
            <Button
              key={b.id}
              type="button"
              size="sm"
              variant="outline"
              disabled={full}
              onClick={() =>
                onChange({
                  answerIds: [...answerIds, b.id],
                  correctButtonId,
                })
              }
            >
              <Plus className="mr-1 h-3 w-3" />
              {b.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
