import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  WHEEL_CLUE_MAX,
  WHEEL_ALTERNATIVES_MAX,
  WHEEL_WORD_MAX,
  type RowProblem,
  type WheelLetterDraft,
  type WheelMode,
} from "@/lib/letterWheel";
import { cn } from "@/lib/utils";

interface Props {
  row: WheelLetterDraft;
  problem: RowProblem | null;
  showProblem: boolean;
  onChange: (row: WheelLetterDraft) => void;
}

/**
 * One letter of the wheel form: hint type, word and clue, then (once the row is in use) the
 * other accepted answers, with its own error under it.
 */
export function WheelLetterRow({ row, problem, showProblem, onChange }: Props) {
  const { t } = useTranslation();
  const errorId = `wheel-row-${row.letter}-error`;
  const shown = showProblem ? problem : null;
  const message = shown ? problemText(shown, row.letter, t) : null;
  const filled = !!(row.word.trim() || row.clue.trim() || row.others.trim());

  return (
    <li
      className={cn(
        "grid grid-cols-[2.25rem_1fr] gap-x-3 gap-y-2 rounded-lg border p-2 sm:grid-cols-[2.25rem_9rem_12rem_1fr]",
        shown
          ? "border-destructive ring-1 ring-destructive"
          : filled
            ? "bg-card"
            : "bg-muted/30",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "row-span-4 flex h-9 w-9 items-center justify-center rounded-full font-display text-lg font-bold sm:row-span-1",
          filled
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        {row.letter}
      </span>
      <Select
        value={row.mode}
        onValueChange={(v) => onChange({ ...row, mode: v as WheelMode })}
      >
        <SelectTrigger
          className="h-9"
          aria-label={t("admin.games.letterWheel.mode", { letter: row.letter })}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="STARTS">
            {t("admin.games.letterWheel.modeSTARTS")}
          </SelectItem>
          <SelectItem value="CONTAINS">
            {t("admin.games.letterWheel.modeCONTAINS")}
          </SelectItem>
        </SelectContent>
      </Select>
      <Input
        value={row.word}
        maxLength={WHEEL_WORD_MAX}
        placeholder={t("admin.games.letterWheel.word")}
        aria-label={t("admin.games.letterWheel.wordLabel", {
          letter: row.letter,
        })}
        aria-invalid={!!shown}
        aria-describedby={message ? errorId : undefined}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange({ ...row, word: e.target.value })}
        className="h-9 font-display uppercase tracking-wide"
      />
      <Input
        value={row.clue}
        maxLength={WHEEL_CLUE_MAX}
        placeholder={t("admin.games.letterWheel.clue")}
        aria-label={t("admin.games.letterWheel.clueLabel", {
          letter: row.letter,
        })}
        aria-invalid={!!shown}
        aria-describedby={message ? errorId : undefined}
        autoComplete="off"
        onChange={(e) => onChange({ ...row, clue: e.target.value })}
        className="h-9"
      />
      {filled && (
        <Input
          value={row.others}
          maxLength={(WHEEL_WORD_MAX + 2) * WHEEL_ALTERNATIVES_MAX + 20}
          placeholder={t("admin.games.letterWheel.others")}
          aria-label={t("admin.games.letterWheel.othersLabel", {
            letter: row.letter,
          })}
          aria-invalid={!!shown}
          aria-describedby={message ? errorId : undefined}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => onChange({ ...row, others: e.target.value })}
          className="h-9 uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal sm:col-span-3 sm:col-start-2"
        />
      )}
      {message && (
        <p
          id={errorId}
          className="col-start-2 text-sm text-destructive sm:col-span-3"
        >
          {message}
        </p>
      )}
    </li>
  );
}

function problemText(p: RowProblem, letter: string, t: TFunction): string {
  switch (p.kind) {
    case "missingWord":
      return t("admin.games.letterWheel.errors.missingWord");
    case "missingClue":
      return t("admin.games.letterWheel.errors.missingClue");
    case "clueTooLong":
      return t("admin.games.letterWheel.errors.clueTooLong");
    case "noFit":
      return t(`admin.games.letterWheel.errors.noFit${p.mode}`, { letter });
    case "word":
      return wordCheckText(p.check, t);
    case "other":
      return t("admin.games.letterWheel.errors.other", {
        word: p.word,
        problem: wordCheckText(p.check, t),
      });
    case "otherNoFit":
      return t(`admin.games.letterWheel.errors.otherNoFit${p.mode}`, {
        word: p.word,
        letter,
      });
    case "tooManyOthers":
      return t("admin.games.letterWheel.errors.tooManyOthers");
  }
}

function wordCheckText(
  check: Extract<RowProblem, { kind: "word" }>["check"],
  t: TFunction,
): string {
  return check.reason === "badChars"
    ? t("admin.games.letterWheel.errors.badChars", {
        chars: (check.badChars ?? []).map((c) => `«${c}»`).join(" "),
      })
    : t(`admin.games.letterWheel.errors.${check.reason}`);
}
