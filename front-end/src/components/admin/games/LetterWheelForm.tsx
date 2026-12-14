import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ALPHABET,
  WHEEL_MIN_LETTERS,
  WHEEL_TOPIC_MAX,
  checkLetterRow,
  isRowEmpty,
  type AdminLetterWheel,
  type LetterWheelInput,
  fromDraft,
  toDraft,
  type WheelLetterDraft,
} from "@/lib/letterWheel";
import { cn } from "@/lib/utils";
import { WheelLetterRow } from "./WheelLetterRow";

interface Props {
  /** The wheel being edited, or null to create one. */
  wheel: AdminLetterWheel | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Saves; resolves to an error message to show, or null when saved. */
  onSave: (input: LetterWheelInput) => Promise<string | null>;
}

const blankRows = (wheel: AdminLetterWheel | null): WheelLetterDraft[] =>
  [...ALPHABET].map((letter) => {
    const existing = wheel?.letters.find((l) => l.letter === letter);
    return existing
      ? toDraft(existing)
      : { letter, mode: "STARTS", word: "", clue: "", others: "" };
  });

/** Create/edit dialog: optional topic and one row per letter of the alphabet. */
export function LetterWheelForm({ wheel, open, onOpenChange, onSave }: Props) {
  const { t } = useTranslation();
  const [topic, setTopic] = useState(wheel?.topic ?? "");
  const [rows, setRows] = useState<WheelLetterDraft[]>(() => blankRows(wheel));
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const problems = useMemo(() => rows.map(checkLetterRow), [rows]);
  const filled = rows.filter((r) => !isRowEmpty(r)).length;
  const topicTooLong =
    topic.trim().replace(/\s+/g, " ").length > WHEEL_TOPIC_MAX;
  const invalid =
    problems.some((p) => p !== null) ||
    filled < WHEEL_MIN_LETTERS ||
    topicTooLong;

  const change = (i: number, row: WheelLetterDraft) => {
    setRows((rs) => rs.map((r, j) => (j === i ? row : r)));
    setTouched((s) => new Set(s).add(row.letter));
    setServerError(null);
  };

  const submit = async () => {
    setTried(true);
    if (invalid || saving) return;
    setSaving(true);
    setServerError(null);
    const error = await onSave({
      topic,
      letters: rows.filter((r) => !isRowEmpty(r)).map(fromDraft),
    });
    setSaving(false);
    if (error) setServerError(error);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-4xl flex-col gap-0 p-0">
        <DialogHeader className="border-b p-6 pb-4">
          <DialogTitle>
            {wheel
              ? t("admin.games.letterWheel.editTitle")
              : t("admin.games.letterWheel.createTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("admin.games.letterWheel.rowsHelp")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {serverError && (
              <p role="alert" className="text-sm text-destructive">
                {serverError}
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="letter-wheel-topic">
                {t("admin.games.letterWheel.topic")}
              </Label>
              <Input
                id="letter-wheel-topic"
                value={topic}
                placeholder={t("admin.games.letterWheel.topicPlaceholder")}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setServerError(null);
                }}
                aria-invalid={topicTooLong}
                aria-describedby="letter-wheel-topic-help"
                className="max-w-md"
              />
              <p
                id="letter-wheel-topic-help"
                className={
                  topicTooLong
                    ? "text-sm text-destructive"
                    : "text-xs text-muted-foreground"
                }
              >
                {topicTooLong
                  ? t("admin.games.letterWheel.errors.topicTooLong")
                  : t("admin.games.letterWheel.topicHelp")}
              </p>
            </div>
            <ol className="flex flex-col gap-2">
              {rows.map((row, i) => (
                <WheelLetterRow
                  key={row.letter}
                  row={row}
                  problem={problems[i]}
                  showProblem={tried || touched.has(row.letter)}
                  onChange={(r) => change(i, r)}
                />
              ))}
            </ol>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-background p-4 sm:px-6">
            <div className="text-sm" aria-live="polite">
              <span className="font-semibold">
                {t("admin.games.letterWheel.filled", { filled })}
              </span>
              {filled < WHEEL_MIN_LETTERS && (
                <span
                  className={cn(
                    "ml-2",
                    tried ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {t("admin.games.letterWheel.needMore")}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t("admin.games.letterWheel.cancel")}
              </Button>
              <Button type="submit" disabled={saving || invalid}>
                {t("admin.games.letterWheel.save")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
