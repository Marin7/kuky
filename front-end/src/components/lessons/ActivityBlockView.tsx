import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import type {
  ActivityPublicContent,
  ButtonBlockContent,
  ImageBlockContent,
} from "@/lib/pageBlocks";
import { lessonImageUrl } from "@/lib/lessonImages";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { useActivity } from "./ActivityContext";
import { GroupBlockFrame } from "./GroupBlockView";
import { useReportActivityDone } from "./PageCompletionContext";

/** One linked answer as the builder's try-it preview draws it: a button or (spec 088) an image. */
export type ActivityPreviewAnswer =
  | { id: string; kind: "BUTTON"; content: ButtonBlockContent }
  | { id: string; kind: "IMAGE"; content: ImageBlockContent };

interface Props {
  activityId: string;
  content: ActivityPublicContent;
  /**
   * Builder preview only: the linked answers drawn inside the frame so the teacher can try the
   * activity. On the public page the answers sit elsewhere (see LinkedButton / LinkedImageAnswer).
   */
  answers?: ActivityPreviewAnswer[];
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
  const { t } = useTranslation();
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
          {answers.map((answer, i) => {
            const state =
              (status.kind === "correct" || status.kind === "wrong") &&
              status.id === answer.id
                ? status.kind
                : null;
            return answer.kind === "IMAGE" ? (
              <PreviewImageAnswer
                key={answer.id}
                content={answer.content}
                label={
                  answer.content.alt ||
                  t("pageBlocks.activityAnswer", { n: i + 1 })
                }
                disabled={activity?.locked}
                state={state}
                onClick={() => void activity?.choose(answer.id)}
              />
            ) : (
              <ButtonBlockView
                key={answer.id}
                bare
                content={answer.content}
                disabled={activity?.locked}
                state={state}
                onClick={() => void activity?.choose(answer.id)}
              />
            );
          })}
        </div>
      )}
      <ActivityFeedback activityId={activityId} />
    </GroupBlockFrame>
  );
}

/**
 * An image answer in the builder's try-it preview (spec 088): a compact picture in a real button
 * (an `<img>` may sit inside one), with the same right/wrong ring and icon as button answers.
 */
function PreviewImageAnswer({
  content,
  label,
  disabled,
  state,
  onClick,
}: {
  content: ImageBlockContent;
  label: string;
  disabled?: boolean;
  state: "correct" | "wrong" | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative rounded-lg border bg-card p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed",
        state === "correct"
          ? "ring-4 ring-green-500 ring-offset-2"
          : state === "wrong"
            ? "ring-4 ring-red-500 ring-offset-2"
            : disabled
              ? "opacity-60"
              : "hover:ring-2 hover:ring-primary/60",
      )}
    >
      <img
        src={lessonImageUrl(content.imageId, content.version)}
        alt=""
        className="h-24 w-auto max-w-[10rem] rounded object-contain"
      />
      {state && (
        <span
          className={cn(
            "absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full text-white shadow",
            state === "correct" ? "bg-green-600" : "bg-red-600",
          )}
        >
          {state === "correct" ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
      )}
    </button>
  );
}
