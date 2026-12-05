import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DEFAULT_BUTTON,
  type ActivityAnswerResult,
  type ButtonBlockContent,
  type TrueFalsePublicContent,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { GroupBlockFrame } from "./GroupBlockView";

type Status =
  | { kind: "idle" }
  | { kind: "checking"; choice: boolean }
  | { kind: "wrong"; choice: boolean }
  | { kind: "correct"; choice: boolean; explanation?: string };

interface Props {
  content: TrueFalsePublicContent;
  check: (choice: boolean) => Promise<ActivityAnswerResult>;
}

/**
 * A true/false activity: the statement and two buttons, Verdadero / Falso, labelled in the visitor's
 * site language. Each click asks `check` (the server on the public page, a local comparison in the
 * builder). A wrong choice can be retried; the right one locks the buttons and shows the explanation,
 * if any. Nothing is stored: state lives here only, so a reload resets the activity. Shared by the
 * public page and the builder preview.
 */
export function TrueFalseBlockView({ content, check }: Props) {
  const { t } = useTranslation();
  const promptId = useId();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [failed, setFailed] = useState(false);

  const locked = status.kind === "correct" || status.kind === "checking";

  const choose = async (choice: boolean) => {
    if (locked) return;
    const before = status;
    setFailed(false);
    setStatus({ kind: "checking", choice });
    try {
      const result = await check(choice);
      setStatus(
        result.correct
          ? { kind: "correct", choice, explanation: result.explanation }
          : { kind: "wrong", choice },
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

  const options: { value: boolean; content: ButtonBlockContent }[] = [
    {
      value: true,
      content: { ...DEFAULT_BUTTON, label: t("pageBlocks.trueLabel") },
    },
    {
      value: false,
      content: { ...DEFAULT_BUTTON, label: t("pageBlocks.falseLabel") },
    },
  ];

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      <p id={promptId} className="font-medium">
        {content.prompt}
      </p>
      <div
        role="group"
        aria-labelledby={promptId}
        className="flex flex-wrap justify-center gap-3"
      >
        {options.map((option) => (
          <ButtonBlockView
            key={String(option.value)}
            bare
            content={option.content}
            disabled={locked}
            state={
              (status.kind === "correct" || status.kind === "wrong") &&
              status.choice === option.value
                ? status.kind
                : null
            }
            onClick={() => void choose(option.value)}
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
