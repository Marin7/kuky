import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WHEEL_ANSWER_MAX } from "@/lib/letterWheel";
import type { AnswerResult } from "@/lib/useLetterWheelGame";

interface Props {
  onAnswer: (text: string) => AnswerResult;
  onPass: () => void;
  onContinue: () => void;
  revealing: boolean;
  busy: boolean;
  disabled: boolean;
}

/** Typing box with Comprobar and Pasar; Continuar instead while a missed word is shown. */
export function WheelAnswerForm({
  onAnswer,
  onPass,
  onContinue,
  revealing,
  busy,
  disabled,
}: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [hint, setHint] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const cont = useRef<HTMLButtonElement>(null);

  // Keep the focus where the keyboard is needed: on Continuar while revealing, else on the box.
  useEffect(() => {
    if (revealing) cont.current?.focus();
    else if (!busy && !disabled) input.current?.focus();
  }, [revealing, busy, disabled]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = onAnswer(text);
    if (r === "empty") {
      setHint(true);
      return;
    }
    if (r === "sent") {
      setText("");
      setHint(false);
    }
  };

  if (revealing) {
    return (
      <div className="flex justify-center">
        <Button
          ref={cont}
          type="button"
          onClick={onContinue}
          className="gap-2"
          autoFocus
        >
          {t("games.letterWheel.continue")}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
      <Label htmlFor="wheel-answer" className="sr-only">
        {t("games.letterWheel.answerLabel")}
      </Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="wheel-answer"
          ref={input}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (hint) setHint(false);
          }}
          onFocus={(e) =>
            e.currentTarget.scrollIntoView({
              block: "nearest",
              behavior: "smooth",
            })
          }
          placeholder={t("games.letterWheel.answerPlaceholder")}
          aria-describedby={hint ? "wheel-answer-hint" : undefined}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          maxLength={WHEEL_ANSWER_MAX}
          disabled={disabled}
          className="h-11 text-base sm:flex-1"
        />
        <div className="flex gap-2">
          <Button
            type="submit"
            disabled={disabled || busy}
            className="h-11 flex-1 sm:flex-none"
          >
            {t("games.letterWheel.check")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onPass}
            disabled={disabled || busy}
            className="h-11 flex-1 gap-2 sm:flex-none"
          >
            <SkipForward aria-hidden className="h-4 w-4" />
            {t("games.letterWheel.pass")}
          </Button>
        </div>
      </div>
      {hint && (
        <p id="wheel-answer-hint" className="text-sm text-muted-foreground">
          {t("games.letterWheel.emptyAnswer")}
        </p>
      )}
    </form>
  );
}
