import { useTranslation } from "react-i18next";
import {
  MATCHING_WRONG_TRIES_TO_REVEAL,
  type MatchingPublicContent,
  type MatchingResult,
  type MatchingReveal,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useMatching } from "./MatchingContext";
import { useMergedCheck } from "./PageCheckContext";
import { useReportActivityDone } from "./PageCompletionContext";

interface Props {
  activityId: string;
  content: MatchingPublicContent;
  /** The server on the public page, a local compare in the builder preview. */
  check: (pairs: (string | null)[]) => Promise<MatchingResult>;
  reveal: () => Promise<MatchingReveal>;
}

/**
 * A matching activity block (spec 077): the optional instruction, a Comprobar button, the feedback,
 * the explanation and, after a few wrong checks, Mostrar respuesta. The items themselves are separate
 * button, text and image blocks linked to this activity (`MatchingItem`); the selection and the pairs
 * live in the page-level MatchingProvider. Nothing is stored.
 */
export function MatchingBlockView({
  activityId,
  content,
  check,
  reveal,
}: Props) {
  const { t } = useTranslation();
  const matching = useMatching(activityId);
  const matchingKind = matching?.state.status.kind;
  useReportActivityDone(
    activityId,
    matchingKind === "correct" || matchingKind === "revealed",
  );
  const leftIds = content.leftIds ?? [];
  const rightIds = content.rightIds ?? [];
  // The latest check (it closes over the block's content) is what the provider calls.
  matching?.register(activityId, { leftIds, rightIds, check, reveal });
  const merged = useMergedCheck(
    activityId,
    {
      ready:
        leftIds.length > 0 &&
        leftIds.every((l) => Boolean(matching?.state.pairs[l])),
      done: matchingKind === "correct" || matchingKind === "revealed",
      busy: matchingKind === "checking",
    },
    () => matching?.check(),
  );

  if (!matching) return null;
  const { state, locked } = matching;
  const { status } = state;
  const allPaired = leftIds.length > 0 && leftIds.every((l) => state.pairs[l]);
  const prompt = content.prompt.trim();
  const rightCount = Object.values(state.marks).filter(Boolean).length;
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
            ? t("pageBlocks.matchingRevealed")
            : status.kind === "wrong"
              ? t("pageBlocks.matchingIncorrect", {
                  right: rightCount,
                  total: leftIds.length,
                })
              : "";
  const explanation =
    status.kind === "correct" || status.kind === "revealed"
      ? status.explanation
      : undefined;
  const canReveal =
    !locked && state.wrongTries >= MATCHING_WRONG_TRIES_TO_REVEAL;

  // With the page-level button and no instruction, nothing shows until the feedback: no empty frame.
  const bare =
    merged && prompt === "" && message === "" && !explanation && !canReveal;

  return (
    <GroupBlockFrame bare={bare} className="my-6 space-y-3">
      {prompt !== "" && <p className="font-medium">{prompt}</p>}
      {(!merged || canReveal) && (
        <div className="flex flex-wrap justify-center gap-2">
          {!merged && (
            <Button
              type="button"
              disabled={locked || !allPaired}
              onClick={() => void matching.check()}
            >
              {t("pageBlocks.fillAnswerCheck")}
            </Button>
          )}
          {canReveal && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void matching.reveal()}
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
