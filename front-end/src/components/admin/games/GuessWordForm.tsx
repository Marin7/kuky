import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  GUESS_WORD_DESCRIPTION_MAX,
  SOLVE_ANSWER_MAX,
  normalizeGuessWord,
  type AdminGuessWord,
  type GuessWordInput,
} from "@/lib/guessWord";

interface Props {
  /** The word being edited, or null to create one. */
  word: AdminGuessWord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Saves; resolves to an error message to show, or null when saved. */
  onSave: (input: GuessWordInput) => Promise<string | null>;
}

/** Create/edit dialog: the word (checked with the same rules as the server) and its clue. */
export function GuessWordForm({ word, open, onOpenChange, onSave }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState(word?.word ?? "");
  const [description, setDescription] = useState(word?.description ?? "");
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const check = normalizeGuessWord(text);
  const wordError = check.ok
    ? null
    : check.reason === "badChars"
      ? t("admin.games.errors.badChars", {
          chars: (check.badChars ?? []).map((c) => `«${c}»`).join(" "),
        })
      : t(`admin.games.errors.${check.reason}`);
  const trimmedDescription = description.trim();
  const descriptionError = !trimmedDescription
    ? t("admin.games.errors.descriptionRequired")
    : trimmedDescription.length > GUESS_WORD_DESCRIPTION_MAX
      ? t("admin.games.errors.descriptionLength")
      : null;
  const invalid = !!wordError || !!descriptionError;

  const submit = async () => {
    setTouched(true);
    if (invalid || saving) return;
    setSaving(true);
    setServerError(null);
    const error = await onSave({ word: text, description });
    setSaving(false);
    if (error) setServerError(error);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {word ? t("admin.games.editTitle") : t("admin.games.createTitle")}
          </DialogTitle>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="guess-word-word">{t("admin.games.word")}</Label>
            <Input
              id="guess-word-word"
              value={text}
              maxLength={SOLVE_ANSWER_MAX}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => {
                setText(e.target.value);
                setServerError(null);
              }}
              aria-invalid={touched && !!wordError}
              aria-describedby="guess-word-word-help"
              className="font-display text-lg uppercase tracking-wide"
            />
            <p
              id="guess-word-word-help"
              className={
                touched && wordError
                  ? "text-sm text-destructive"
                  : "text-xs text-muted-foreground"
              }
            >
              {touched && wordError ? wordError : t("admin.games.wordHelp")}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="guess-word-description">
              {t("admin.games.descriptionLabel")}
            </Label>
            <Textarea
              id="guess-word-description"
              value={description}
              rows={3}
              onChange={(e) => {
                setDescription(e.target.value);
                setServerError(null);
              }}
              aria-invalid={touched && !!descriptionError}
              aria-describedby="guess-word-description-help"
            />
            <p
              id="guess-word-description-help"
              className={
                touched && descriptionError
                  ? "text-sm text-destructive"
                  : "text-xs text-muted-foreground"
              }
            >
              {touched && descriptionError
                ? descriptionError
                : t("admin.games.descriptionHelp", {
                    count: trimmedDescription.length,
                    max: GUESS_WORD_DESCRIPTION_MAX,
                  })}
            </p>
          </div>
          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("admin.games.cancel")}
            </Button>
            <Button type="submit" disabled={saving || (touched && invalid)}>
              {t("admin.games.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
