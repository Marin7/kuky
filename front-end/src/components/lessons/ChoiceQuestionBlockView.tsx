import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import {
  type ChoiceAnswerResult,
  type ChoiceQuestionPublicContent,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";

type Status =
  | { kind: "idle" }
  | { kind: "checking"; index: number }
  | { kind: "wrong"; index: number }
  | { kind: "correct"; index: number; explanation?: string };

/**
 * A lesson page choice question: the prompt and its options as buttons. Each click asks `check`
 * (the server on the public page, a local comparison in the builder). A wrong answer can be
 * retried; the right one locks the options and shows the explanation, if any. Nothing is stored:
 * state lives here only, so a reload resets the question. Shared by the public page and the
 * builder preview.
 */
export function ChoiceQuestionBlockView({
  content,
  check,
}: {
  content: ChoiceQuestionPublicContent;
  check: (optionIndex: number) => Promise<ChoiceAnswerResult>;
}) {
  const { t } = useTranslation();
  const promptId = useId();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [failed, setFailed] = useState(false);

  const locked = status.kind === "correct" || status.kind === "checking";

  const choose = async (index: number) => {
    if (locked) return;
    const before = status;
    setFailed(false);
    setStatus({ kind: "checking", index });
    try {
      const result = await check(index);
      setStatus(
        result.correct
          ? { kind: "correct", index, explanation: result.explanation }
          : { kind: "wrong", index },
      );
    } catch {
      setStatus(before);
      setFailed(true);
    }
  };

  const message = failed
    ? t("pageBlocks.choiceCheckFailed")
    : status.kind === "correct"
      ? t("pageBlocks.choiceCorrect")
      : status.kind === "wrong"
        ? t("pageBlocks.choiceIncorrect")
        : status.kind === "checking"
          ? t("pageBlocks.choiceChecking")
          : "";

  return (
    <div className="my-6 space-y-3">
      <p id={promptId} className="font-medium">
        {content.prompt}
      </p>
      <div
        role="group"
        aria-labelledby={promptId}
        className="flex flex-col gap-2"
      >
        {content.options.map((option, i) => {
          const state =
            (status.kind === "correct" || status.kind === "wrong") &&
            status.index === i
              ? status.kind
              : null;
          return (
            <button
              key={i}
              type="button"
              disabled={locked}
              onClick={() => void choose(i)}
              className={cn(
                "flex w-full min-w-0 items-center justify-between gap-2 rounded-md border px-4 py-2 text-left text-sm transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                state === null && "bg-background hover:bg-accent",
                state === null && locked && "opacity-60 hover:bg-background",
                state === "correct" &&
                  "border-green-600 bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-100",
                state === "wrong" &&
                  "border-red-600 bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100",
              )}
            >
              <span className="min-w-0 break-words">{option}</span>
              {state === "correct" && (
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              {state === "wrong" && (
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="min-h-5 text-sm">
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
    </div>
  );
}
