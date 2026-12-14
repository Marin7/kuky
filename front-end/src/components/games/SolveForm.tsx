import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SOLVE_ANSWER_MAX } from "@/lib/guessWord";
import type { SolveResult } from "@/lib/useGuessWordRound";

interface Props {
  disabled: boolean;
  wrongWords: string[];
  onSolve: (text: string) => SolveResult;
}

/** "Resolver": type the whole word. A wrong answer costs one life; a repeated one is free. */
export function SolveForm({ disabled, wrongWords, onSolve }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const close = () => {
    setOpen(false);
    setText("");
    setMessage(null);
  };

  const submit = () => {
    const result = onSolve(text);
    if (result === "invalid") setMessage(t("games.guessWord.invalidAnswer"));
    else if (result === "repeat") setMessage(t("games.guessWord.alreadyTried"));
    else close();
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {open ? (
        <form
          className="flex w-full max-w-md flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor="guess-word-solve" className="text-sm font-medium">
            {t("games.guessWord.solveLabel")}
          </label>
          <div className="flex gap-2">
            <Input
              id="guess-word-solve"
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={SOLVE_ANSWER_MAX}
              value={text}
              placeholder={t("games.guessWord.solvePlaceholder")}
              onChange={(e) => {
                setText(e.target.value);
                setMessage(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") close();
              }}
              aria-invalid={!!message}
              aria-describedby="guess-word-solve-help"
              className="uppercase"
            />
            <Button type="submit" disabled={disabled}>
              {t("games.guessWord.check")}
            </Button>
            <Button type="button" variant="ghost" onClick={close}>
              {t("games.guessWord.cancel")}
            </Button>
          </div>
          <p
            id="guess-word-solve-help"
            className={
              message
                ? "text-sm text-destructive"
                : "text-xs text-muted-foreground"
            }
            role={message ? "alert" : undefined}
          >
            {message ?? t("games.guessWord.solveHint")}
          </p>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => setOpen(true)}
          className="gap-2"
        >
          <Sparkles aria-hidden className="h-4 w-4" />
          {t("games.guessWord.solve")}
        </Button>
      )}
      {wrongWords.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {t("games.guessWord.triedWords")}{" "}
          {wrongWords.map((w, i) => (
            <span key={w}>
              {i > 0 && ", "}
              <span className="font-medium line-through decoration-rose-400">
                {w}
              </span>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
