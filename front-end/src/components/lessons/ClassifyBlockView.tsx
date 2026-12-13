import { useTranslation } from "react-i18next";
import {
  CLASSIFY_WRONG_TRIES_TO_REVEAL,
  type ClassifyPublicContent,
} from "@/lib/pageBlocks";
import { classifyActions } from "@/lib/classifyActivity";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useMergedCheck } from "./PageCheckContext";
import { useReportActivityDone } from "./PageCompletionContext";
import { useClassify } from "./ClassifyContext";

interface Props {
  activityId: string;
  content: ClassifyPublicContent;
}

/**
 * A classify activity block (spec 087): the optional instruction, a Comprobar button (once every item
 * is placed), the feedback, the explanation and, after a few wrong checks, Mostrar respuesta. The items
 * and the category groups are separate blocks of the page (`ClassifyItem`, `ClassifyCategoryFrame`); the
 * placement lives in the page-level ClassifyProvider. Nothing is stored.
 */
export function ClassifyBlockView({ activityId, content }: Props) {
  const { t } = useTranslation();
  const classify = useClassify(activityId);
  const kind = classify?.state.status.kind;
  const done = kind === "correct" || kind === "revealed";
  useReportActivityDone(activityId, done);
  // Public content is checked by the server; admin content (builder try-it, teacher preview) locally.
  if (classify)
    classify.register(
      activityId,
      classifyActions(activityId, content, classify.info.itemIds),
    );
  const merged = useMergedCheck(
    activityId,
    { ready: classify?.allPlaced ?? false, done, busy: kind === "checking" },
    () => classify?.check(),
  );

  if (!classify) return null;
  const { state, locked, info } = classify;
  const { status } = state;
  const prompt = content.prompt.trim();
  const total = info.itemIds.length;
  const wrongCount = info.itemIds.filter(
    (i) => state.marks[i] === false,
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
            ? t("pageBlocks.classifyRevealed")
            : status.kind === "wrong"
              ? t("pageBlocks.classifyIncorrect", {
                  count: wrongCount,
                  total,
                })
              : "";
  const explanation =
    status.kind === "correct" || status.kind === "revealed"
      ? status.explanation
      : undefined;
  const canReveal =
    !locked && state.wrongTries >= CLASSIFY_WRONG_TRIES_TO_REVEAL;
  const bare =
    merged && prompt === "" && message === "" && !explanation && !canReveal;

  return (
    <GroupBlockFrame bare={bare} className="my-6 space-y-3">
      {prompt !== "" && <p className="font-medium">{prompt}</p>}
      {!locked && !bare && (
        <p className="text-center text-xs text-muted-foreground">
          {t("pageBlocks.classifyHelp")}
        </p>
      )}
      {((!merged && !locked) || canReveal) && (
        <div className="flex flex-wrap justify-center gap-2">
          {!merged && !locked && (
            <Button
              type="button"
              disabled={!classify.allPlaced}
              onClick={() => void classify.check()}
            >
              {t("pageBlocks.fillAnswerCheck")}
            </Button>
          )}
          {canReveal && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void classify.reveal()}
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
