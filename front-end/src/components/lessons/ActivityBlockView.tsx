import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  ActivityAnswerResult,
  ActivityPublicContent,
  ButtonBlockContent,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { GroupBlockFrame } from "./GroupBlockView";

type Status =
  | { kind: "idle" }
  | { kind: "checking"; id: string }
  | { kind: "wrong"; id: string }
  | { kind: "correct"; id: string; explanation?: string };

interface Props {
  content: ActivityPublicContent;
  /** The answer buttons, in order. */
  answers: { id: string; content: ButtonBlockContent }[];
  check: (buttonId: string) => Promise<ActivityAnswerResult>;
}

/**
 * A lesson page activity: the prompt and its answer buttons. Each click asks `check` (the server
 * on the public page, a local comparison in the builder). A wrong answer can be retried; the right
 * one locks the answers and shows the explanation, if any. Nothing is stored: state lives here
 * only, so a reload resets the activity. Shared by the public page and the builder preview.
 */
export function ActivityBlockView({ content, answers, check }: Props) {
  const { t } = useTranslation();
  const promptId = useId();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [failed, setFailed] = useState(false);

  const locked = status.kind === "correct" || status.kind === "checking";

  const choose = async (id: string) => {
    if (locked) return;
    const before = status;
    setFailed(false);
    setStatus({ kind: "checking", id });
    try {
      const result = await check(id);
      setStatus(
        result.correct
          ? { kind: "correct", id, explanation: result.explanation }
          : { kind: "wrong", id },
      );
    } catch {
      setStatus(before);
      setFailed(true);
    }
  };

  const message = failed
    ? t("pageBlocks.activityCheckFailed")
    : status.kind === "correct"
      ? t("pageBlocks.activityCorrect")
      : status.kind === "wrong"
        ? t("pageBlocks.activityIncorrect")
        : status.kind === "checking"
          ? t("pageBlocks.activityChecking")
          : "";

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      {content.prompt && (
        <p id={promptId} className="font-medium">
          {content.prompt}
        </p>
      )}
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
            disabled={locked}
            state={
              (status.kind === "correct" || status.kind === "wrong") &&
              status.id === answer.id
                ? status.kind
                : null
            }
            onClick={() => void choose(answer.id)}
          />
        ))}
      </div>
      <div aria-live="polite" className="min-h-5 text-center text-sm">
        {message !== "" && (
          <p
            className={cn(
              "font-medium",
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
        {status.kind === "correct" && status.explanation && (
          <p className="mt-1 text-muted-foreground">{status.explanation}</p>
        )}
      </div>
    </GroupBlockFrame>
  );
}
