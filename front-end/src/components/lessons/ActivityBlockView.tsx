import { useId } from "react";
import { useTranslation } from "react-i18next";
import type {
  ActivityPublicContent,
  ButtonBlockContent,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { useActivity } from "./ActivityContext";
import { GroupBlockFrame } from "./GroupBlockView";
import { useReportActivityDone } from "./PageCompletionContext";

interface Props {
  activityId: string;
  content: ActivityPublicContent;
  /**
   * Builder preview only: the linked buttons drawn inside the frame so the teacher can try the
   * activity. On the public page the answer buttons sit elsewhere (see LinkedButton).
   */
  answers?: { id: string; content: ButtonBlockContent }[];
}

/**
 * The right/wrong message and the explanation of a button activity, in an aria-live region that is
 * always rendered (empty until the first answer) so the result is announced. On the public page it
 * sits right under the activity's last answer button (see LinkedButton in BlockRenderer); in the
 * builder's try-it preview, inside the activity frame under the answers.
 */
export function ActivityFeedback({ activityId }: { activityId: string }) {
  const { t } = useTranslation();
  const activity = useActivity(activityId);
  const status = activity?.status ?? { kind: "idle" as const };
  const failed = activity?.failed ?? false;

  const message = failed
    ? activity?.stale
      ? t("pagePublish.activityChanged")
      : t("pageBlocks.activityCheckFailed")
    : status.kind === "correct"
      ? t("pageBlocks.activityCorrect")
      : status.kind === "wrong"
        ? t("pageBlocks.activityIncorrect")
        : status.kind === "checking"
          ? t("pageBlocks.activityChecking")
          : "";
  const explanation =
    status.kind === "correct" ? status.explanation : undefined;

  return (
    <div aria-live="polite" className="text-center text-sm">
      {message !== "" && (
        <p
          className={cn(
            "mt-2 font-medium",
            failed
              ? "text-destructive"
              : status.kind === "correct"
                ? "text-green-700 dark:text-green-400"
                : status.kind === "wrong"
                  ? "text-red-700 dark:text-red-400"
                  : "text-muted-foreground",
          )}
        >
          {message}
        </p>
      )}
      {explanation && (
        <p className="mt-1 text-muted-foreground">{explanation}</p>
      )}
    </div>
  );
}

/**
 * A lesson page activity (spec 074). On the public page it shows just its prompt, in a frame only as
 * tall as the text (nothing at all without a prompt); the feedback appears under the answer buttons,
 * which are ordinary blocks placed anywhere on the page. Each click is checked by the
 * ActivityProvider (the server on the public page, a local comparison in the builder). A wrong
 * answer can be retried; the right one locks the answers. Nothing is stored: a reload resets it.
 * With `answers` (the builder's try-it preview) the buttons and the feedback are drawn in the frame.
 */
export function ActivityBlockView({ activityId, content, answers }: Props) {
  const promptId = useId();
  const activity = useActivity(activityId);
  const status = activity?.status ?? { kind: "idle" as const };
  useReportActivityDone(activityId, status.kind === "correct");

  if (!answers) {
    if (!content.prompt) return null;
    return (
      <GroupBlockFrame className="my-6">
        <p className="font-medium">{content.prompt}</p>
      </GroupBlockFrame>
    );
  }

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      {content.prompt && (
        <p id={promptId} className="font-medium">
          {content.prompt}
        </p>
      )}
      {answers && (
        <div
          role="group"
          aria-labelledby={content.prompt ? promptId : undefined}
          className="flex flex-wrap justify-center gap-3"
        >
          {answers.map((answer) => (
            <ButtonBlockView
              key={answer.id}
              bare
              content={answer.content}
              disabled={activity?.locked}
              state={
                (status.kind === "correct" || status.kind === "wrong") &&
                status.id === answer.id
                  ? status.kind
                  : null
              }
              onClick={() => void activity?.choose(answer.id)}
            />
          ))}
        </div>
      )}
      <ActivityFeedback activityId={activityId} />
    </GroupBlockFrame>
  );
}
