import { useTranslation } from "react-i18next";
import {
  FIND_ERRORS_WRONG_TRIES_TO_REVEAL,
  type FindErrorsPublicContent,
} from "@/lib/pageBlocks";
import { findErrorsActions } from "@/lib/findErrorsActivity";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useMergedCheck } from "./PageCheckContext";
import { useReportActivityDone } from "./PageCompletionContext";
import { useFindErrors } from "./FindErrorsContext";

interface Props {
  activityId: string;
  content: FindErrorsPublicContent;
}

/**
 * A find-the-errors activity block (spec 089): the optional instruction, how many errors there are and how
 * many are marked, a Comprobar button (once exactly that many are marked), the feedback, the explanation and,
 * after a few wrong checks, Mostrar respuesta. The items are separate blocks of the page (`FindErrorsItem`);
 * the marks live in the page-level FindErrorsProvider. Nothing is stored.
 */
export function FindErrorsBlockView({ activityId, content }: Props) {
  const { t } = useTranslation();
  const find = useFindErrors(activityId);
  const kind = find?.state.status.kind;
  const done = kind === "correct" || kind === "revealed";
  useReportActivityDone(activityId, done);
  // Public content is checked by the server; admin content (builder try-it, teacher preview) locally.
  if (find)
    find.register(
      activityId,
      findErrorsActions(activityId, content, find.info.itemIds),
    );
  const merged = useMergedCheck(
    activityId,
    { ready: find?.ready ?? false, done, busy: kind === "checking" },
    () => find?.check(),
  );

  if (!find) return null;
  const { state, locked, info } = find;
  const { status } = state;
  const prompt = content.prompt.trim();
  const errorCount = info.errorCount;
  const wrongMarks = state.marked.filter(
    (b) => state.results[b] === false,
  ).length;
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
            ? t("pageBlocks.findErrorsRevealed")
            : status.kind === "wrong"
              ? t("pageBlocks.findErrorsIncorrect", {
                  count: wrongMarks,
                  total: errorCount,
                })
              : state.capped
                ? t("pageBlocks.findErrorsCapped", { count: errorCount })
                : "";
  const explanation =
    status.kind === "correct" || status.kind === "revealed"
      ? status.explanation
      : undefined;
  const canReveal =
    !locked && state.wrongTries >= FIND_ERRORS_WRONG_TRIES_TO_REVEAL;

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      {prompt !== "" && <p className="font-medium">{prompt}</p>}
      <p className="text-center text-sm text-muted-foreground">
        {t("pageBlocks.findErrorsCount", { count: errorCount })}
        {!locked &&
          ` · ${t("pageBlocks.findErrorsMarked", {
            marked: state.marked.length,
            total: errorCount,
          })}`}
      </p>
      {!locked && (
        <p className="text-center text-xs text-muted-foreground">
          {t("pageBlocks.findErrorsHelp")}
        </p>
      )}
      {((!merged && !locked) || canReveal) && (
        <div className="flex flex-wrap justify-center gap-2">
          {!merged && !locked && (
            <Button
              type="button"
              disabled={!find.ready}
              onClick={() => void find.check()}
            >
              {t("pageBlocks.fillAnswerCheck")}
            </Button>
          )}
          {canReveal && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void find.reveal()}
            >
              {t("pageBlocks.fillAnswerReveal")}
            </Button>
          )}
        </div>
      )}
      <div aria-live="polite" className="min-h-5 text-center text-sm">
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
