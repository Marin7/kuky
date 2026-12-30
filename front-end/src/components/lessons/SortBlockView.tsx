import { useTranslation } from "react-i18next";
import {
  SORT_WRONG_TRIES_TO_REVEAL,
  type SortPublicContent,
} from "@/lib/pageBlocks";
import { sortActions } from "@/lib/sortActivity";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useMergedCheck } from "./PageCheckContext";
import { useReportActivityDone } from "./PageCompletionContext";
import { useSort } from "./SortContext";

interface Props {
  activityId: string;
  content: SortPublicContent;
}

/**
 * A sort activity block (spec 086): the optional instruction, a Comprobar button, the feedback, the
 * explanation and, after a few wrong checks, Mostrar respuesta. The items are separate button, text
 * and image blocks linked to this activity, shown in their own places (`SortItem`); the arrangement
 * lives in the page-level SortProvider. Every arrangement can be checked. Nothing is stored.
 */
export function SortBlockView({ activityId, content }: Props) {
  const { t } = useTranslation();
  const sort = useSort(activityId);
  const kind = sort?.state.status.kind;
  const done = kind === "correct" || kind === "revealed";
  useReportActivityDone(activityId, done);
  // Public content is checked by the server; admin content (builder try-it, teacher preview) locally.
  // The latest actions (they close over the block's content) are what the provider calls.
  if (sort)
    sort.register(
      activityId,
      sortActions(activityId, content, sort.blocksById),
    );
  const total = sort?.state.arrangement.length ?? 0;
  const merged = useMergedCheck(
    activityId,
    { ready: total > 0, done, busy: kind === "checking" },
    () => sort?.check(),
  );

  if (!sort) return null;
  const { state, locked } = sort;
  const { status } = state;
  const prompt = content.prompt.trim();
  const rightCount = state.marks.filter((m) => m === true).length;
  const message =
    status.kind === "failed"
      ? status.stale
        ? t("pagePublish.activityChanged")
        : t("pageBlocks.activityCheckFailed")
      : status.kind === "checking"
        ? t("pageBlocks.activityChecking")
        : status.kind === "correct"
          ? t("pageBlocks.activityCorrect")
          : status.kind === "revealed"
            ? t("pageBlocks.sortRevealed")
            : status.kind === "wrong"
              ? t("pageBlocks.sortIncorrect", { right: rightCount, total })
              : "";
  const explanation =
    status.kind === "correct" || status.kind === "revealed"
      ? status.explanation
      : undefined;
  const canReveal = !locked && state.wrongTries >= SORT_WRONG_TRIES_TO_REVEAL;
  const bare =
    merged && prompt === "" && message === "" && !explanation && !canReveal;

  return (
    <GroupBlockFrame bare={bare} className="my-6 space-y-3">
      {prompt !== "" && <p className="font-medium">{prompt}</p>}
      {!locked && !bare && (
        <p className="text-center text-xs text-muted-foreground">
          {t(
            content.arrows
              ? "pageBlocks.sortHelpArrows"
              : "pageBlocks.sortHelp",
          )}
        </p>
      )}
      {(!merged || canReveal) && (
        <div className="flex flex-wrap justify-center gap-2">
          {!merged && (
            <Button
              type="button"
              disabled={locked || total === 0}
              onClick={() => void sort.check()}
            >
              {t("pageBlocks.fillAnswerCheck")}
            </Button>
          )}
          {canReveal && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void sort.reveal()}
            >
              {t("pageBlocks.fillAnswerReveal")}
            </Button>
          )}
        </div>
      )}
      <div
        aria-live="polite"
        className={bare ? "text-center text-sm" : "min-h-5 text-center text-sm"}
      >
        {message !== "" && (
          <p
            className={
              status.kind === "failed"
                ? "font-medium text-destructive"
                : status.kind === "correct"
                  ? "font-medium text-green-700 dark:text-green-400"
                  : status.kind === "wrong"
                    ? "font-medium text-red-700 dark:text-red-400"
                    : "text-muted-foreground"
            }
          >
            {message}
          </p>
        )}
        {explanation && (
          <p className="mt-1 text-muted-foreground">{explanation}</p>
        )}
      </div>
    </GroupBlockFrame>
  );
}
