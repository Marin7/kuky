import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type {
  MultiBlankPublicContent,
  MultiBlankResult,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useMultiBlank } from "./MultiBlankContext";
import { useMergedCheck } from "./PageCheckContext";
import { useReportActivityDone } from "./PageCompletionContext";

interface Props {
  activityId: string;
  content: MultiBlankPublicContent;
  /** The server on the public page, a local compare in the builder preview. */
  check: (answers: string[]) => Promise<MultiBlankResult>;
}

/**
 * A multi-blank activity block: the optional instruction, a Comprobar button, the feedback and the
 * explanation. The blanks themselves are separate text box blocks linked to this activity
 * (`LinkedBlankBox`); what they hold lives in the page-level MultiBlankProvider. `check` asks the
 * server on the public page (a local compare in the builder). Nothing is stored.
 */
export function MultiBlankBlockView({ activityId, content, check }: Props) {
  const { t } = useTranslation();
  const blank = useMultiBlank(activityId);
  useReportActivityDone(activityId, blank?.status.kind === "correct");
  const blankIds =
    content.blankIds ?? content.blanks?.map((b) => b.inputId) ?? [];
  const merged = useMergedCheck(
    activityId,
    {
      ready:
        blankIds.length > 0 &&
        blankIds.every((b) => (blank?.typed[b] ?? "").trim() !== ""),
      done: blank?.done ?? false,
      busy: blank?.busy ?? false,
    },
    () => blank?.submit(),
  );

  // The latest check (it closes over the block's content) is what the provider calls.
  useEffect(() => {
    blank?.register({ blankIds, check });
  });

  if (!blank) return null;
  const { status, hint, done, busy } = blank;
  const prompt = content.prompt.trim();
  const message =
    hint === "stale"
      ? t("pagePublish.activityChanged")
      : hint === "failed"
        ? t("pageBlocks.activityCheckFailed")
        : hint === "empty"
          ? t("pageBlocks.multiBlankEmpty")
          : status.kind === "correct"
            ? t("pageBlocks.activityCorrect")
            : status.kind === "wrong"
              ? t("pageBlocks.multiBlankIncorrect")
              : status.kind === "checking"
                ? t("pageBlocks.activityChecking")
                : "";
  const explanation =
    status.kind === "correct" ? status.explanation : undefined;

  // With the page-level button and no instruction, nothing shows until the feedback: no empty frame.
  const bare = merged && prompt === "" && message === "" && !explanation;

  return (
    <GroupBlockFrame bare={bare} className="my-6 space-y-3">
      {prompt !== "" && <p className="font-medium">{prompt}</p>}
      {!merged && (
        <div className="flex justify-center">
          <Button
            type="button"
            disabled={done || busy}
            onClick={() => void blank.submit()}
          >
            {t("pageBlocks.fillAnswerCheck")}
          </Button>
        </div>
      )}
      <div
        aria-live="polite"
        className={bare ? "text-center text-sm" : "min-h-5 text-center text-sm"}
      >
        {message !== "" && (
          <p
            className={
              hint !== null
                ? "font-medium text-destructive"
                : status.kind === "correct"
                  ? "font-medium text-green-700 dark:text-green-400"
                  : status.kind === "wrong"
                    ? "font-medium text-red-700 dark:text-red-400"
                    : "font-medium text-muted-foreground"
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
