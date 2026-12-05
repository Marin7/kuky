import { useId, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  FILL_ANSWER_WRONG_TRIES_TO_REVEAL,
  splitPrompt,
  type ActivityAnswerResult,
  type FillAnswerPublicContent,
  type FillAnswerReveal,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GroupBlockFrame } from "./GroupBlockView";

/** Same cap the server applies to typed text before it counts as simply wrong. */
const FILL_ANSWER_ANSWER_INPUT_MAX = 500;

type Status =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | { kind: "correct"; explanation?: string }
  | { kind: "revealed"; answer: string; explanation?: string };

interface Props {
  content: FillAnswerPublicContent;
  check: (typed: string) => Promise<ActivityAnswerResult>;
  reveal: () => Promise<FillAnswerReveal>;
}

/**
 * A fill-in-the-answer activity: the question with a single-line box (in place of the first `___`,
 * else below) and a Comprobar button. `check` asks the server on the public page (a local compare
 * in the builder). A wrong answer can be retried; after FILL_ANSWER_WRONG_TRIES_TO_REVEAL wrong
 * tries "Mostrar respuesta" appears. Nothing is stored: state lives here only, so a reload resets
 * the activity. Shared by the public page and the builder preview.
 */
export function FillAnswerBlockView({ content, check, reveal }: Props) {
  const { t } = useTranslation();
  const promptId = useId();
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [wrongTries, setWrongTries] = useState(0);
  const [hint, setHint] = useState<"empty" | "failed" | null>(null);

  const done = status.kind === "correct" || status.kind === "revealed";
  const busy = status.kind === "checking";
  const { before, after, inline } = splitPrompt(content.prompt);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (done || busy) return;
    if (typed.trim() === "") {
      setHint("empty");
      return;
    }
    const previous = status;
    setHint(null);
    setStatus({ kind: "checking" });
    try {
      const result = await check(typed);
      if (result.correct) {
        setStatus({ kind: "correct", explanation: result.explanation });
      } else {
        setWrongTries((n) => n + 1);
        setStatus({ kind: "wrong" });
      }
    } catch {
      setStatus(previous);
      setHint("failed");
    }
  };

  const showSolution = async () => {
    if (done || busy) return;
    const previous = status;
    setHint(null);
    setStatus({ kind: "checking" });
    try {
      const result = await reveal();
      setStatus({
        kind: "revealed",
        answer: result.answer,
        explanation: result.explanation,
      });
    } catch {
      setStatus(previous);
      setHint("failed");
    }
  };

  const box = (
    <Input
      id={inputId}
      type="text"
      value={typed}
      maxLength={FILL_ANSWER_ANSWER_INPUT_MAX}
      disabled={done}
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      aria-label={t("pageBlocks.fillAnswerBoxAria")}
      aria-describedby={promptId}
      className={cn(
        "min-w-0",
        inline
          ? "mx-1 inline-block h-8 w-40 max-w-full align-baseline"
          : "w-full",
      )}
      onChange={(e) => {
        setTyped(e.target.value);
        if (hint === "empty") setHint(null);
      }}
    />
  );

  const message =
    hint === "failed"
      ? t("pageBlocks.activityCheckFailed")
      : hint === "empty"
        ? t("pageBlocks.fillAnswerEmpty")
        : status.kind === "correct"
          ? t("pageBlocks.activityCorrect")
          : status.kind === "wrong"
            ? t("pageBlocks.activityIncorrect")
            : status.kind === "checking"
              ? t("pageBlocks.activityChecking")
              : "";
  const explanation =
    status.kind === "correct" || status.kind === "revealed"
      ? status.explanation
      : undefined;

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        <p id={promptId} className="font-medium">
          {before}
          {inline && box}
          {after}
        </p>
        {!inline && box}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button type="submit" disabled={done || busy}>
            {t("pageBlocks.fillAnswerCheck")}
          </Button>
          {!done && wrongTries >= FILL_ANSWER_WRONG_TRIES_TO_REVEAL && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void showSolution()}
            >
              {t("pageBlocks.fillAnswerReveal")}
            </Button>
          )}
        </div>
      </form>
      <div aria-live="polite" className="min-h-5 text-center text-sm">
        {message !== "" && (
          <p
            className={cn(
              "font-medium",
              hint !== null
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
        {status.kind === "revealed" && (
          <p className="font-medium">
            {t("pageBlocks.fillAnswerSolution", { answer: status.answer })}
          </p>
        )}
        {explanation && (
          <p className="mt-1 text-muted-foreground">{explanation}</p>
        )}
      </div>
    </GroupBlockFrame>
  );
}
