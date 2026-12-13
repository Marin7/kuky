import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Link2Off, Plus } from "lucide-react";
import { ACTIVITY_MAX_ANSWERS } from "@/lib/pageBlocks";
import { lessonImageUrl } from "@/lib/lessonImages";
import { Button } from "@/components/ui/button";

/**
 * A block of the page an activity can link as an answer, as the picker sees it: a button
 * (spec 074) or, since spec 088, an image.
 */
export type ActivityAnswerOption = {
  id: string;
  /** The activity it is already linked to (saved), if any — of any kind. */
  activityId?: string;
} & (
  | { kind: "BUTTON"; label: string }
  | { kind: "IMAGE"; imageId: string; version: number; alt: string }
);

/**
 * How an answer option reads in the builder: a button's label, or an image's small thumbnail plus
 * its alt text ("Imagen" when decorative), so the teacher can tell pictures apart.
 */
export function AnswerOptionLabel({
  option,
}: {
  option: ActivityAnswerOption;
}) {
  const { t } = useTranslation();
  if (option.kind === "BUTTON") {
    return <span className="truncate">{option.label}</span>;
  }
  return (
    <span className="flex min-w-0 items-center gap-2">
      <img
        src={lessonImageUrl(option.imageId, option.version)}
        alt=""
        className="h-8 w-8 shrink-0 rounded border object-cover"
      />
      <span className="truncate">
        {option.alt || t("pageBlocks.activityImageUntitled")}
      </span>
    </span>
  );
}

interface Props {
  /** The activity being edited. */
  activityId: string;
  /** Every button and image of the page (top level and inside groups). */
  options: ActivityAnswerOption[];
  answerIds: string[];
  correctButtonId: string | null;
  onChange: (next: {
    answerIds: string[];
    correctButtonId: string | null;
  }) => void;
}

/**
 * Picks which existing buttons and images of the page are an activity's answers (specs 074, 088):
 * link, unlink, reorder and mark the correct one. A block linked to another activity is not offered.
 */
export function ActivityAnswersPicker({
  activityId,
  options,
  answerIds,
  correctButtonId,
  onChange,
}: Props) {
  const { t } = useTranslation();
  const byId = new Map(options.map((b) => [b.id, b]));
  const linked = answerIds
    .map((id) => byId.get(id))
    .filter((b): b is ActivityAnswerOption => b !== undefined);
  const available = options.filter(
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
              <AnswerOptionLabel option={b} />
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
              className={
                b.kind === "IMAGE" ? "h-auto max-w-full py-1" : "max-w-full"
              }
              disabled={full}
              onClick={() =>
                onChange({
                  answerIds: [...answerIds, b.id],
                  correctButtonId,
                })
              }
            >
              <Plus className="mr-1 h-3 w-3" />
              <AnswerOptionLabel option={b} />
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
