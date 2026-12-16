import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CHOICE_SORT_FORM_MAX,
  CHOICE_SORT_HINT_MAX,
  CHOICE_SORT_NOTE_MAX,
  CHOICE_SORT_SENTENCE_MAX,
  CHOICE_SORT_WORD_MAX,
  SORT_KINDS,
  choiceLabel,
  type ChoiceSortDraft,
  type RowProblem,
  type SortKind,
} from "@/lib/choiceSort";
import { cn } from "@/lib/utils";

interface Props {
  kind: SortKind;
  row: ChoiceSortDraft;
  /** 1-based number of the row in the form. */
  n: number;
  problems: RowProblem[];
  /** 1-based numbers of the rows this one repeats. */
  duplicateOf: number[];
  showProblems: boolean;
  onChange: (row: ChoiceSortDraft) => void;
  onRemove: () => void;
}

/**
 * One item of the set form (specs 093, 094): the answer, the word or sentence, optional hint and
 * note, remove. A sentence takes a line of its own.
 */
export function ChoiceSortItemRow({
  kind,
  row,
  n,
  problems,
  duplicateOf,
  showProblems,
  onChange,
  onRemove,
}: Props) {
  const { t } = useTranslation();
  const { i18nKey, choices, radioClass, format } = SORT_KINDS[kind];
  const sentences = format === "GAP_SENTENCE";
  const shown = showProblems ? problems : [];
  const errorId = `choice-row-${row.key}-error`;
  const messages = shown.map((p) =>
    p === "duplicate"
      ? t(`admin.games.${i18nKey}.errors.duplicate`, {
          rows: duplicateOf.join(", "),
        })
      : p === "textEmpty" ||
          p === "textChars" ||
          p === "textLength" ||
          p === "textEdges" ||
          p === "choice"
        ? t(`admin.games.${i18nKey}.errors.${p}` as const)
        : t(`admin.games.choiceSort.errors.${p}`),
  );
  const invalid = shown.length > 0;
  const textInvalid = shown.some(
    (p) => p.startsWith("text") || p.startsWith("gap") || p === "duplicate",
  );

  return (
    <li
      className={cn(
        "grid grid-cols-[2rem_1fr_auto] items-start gap-x-2 gap-y-2 rounded-lg border bg-card p-2",
        sentences
          ? "sm:grid-cols-[2rem_8rem_minmax(10rem,1fr)_minmax(6rem,0.8fr)_minmax(8rem,1.2fr)_auto]"
          : "sm:grid-cols-[2rem_6.5rem_minmax(8rem,1fr)_minmax(7rem,0.8fr)_minmax(9rem,1.2fr)_auto]",
        invalid && "border-destructive ring-1 ring-destructive",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex h-9 items-center justify-center text-sm font-semibold text-muted-foreground",
          sentences && "col-start-1 row-start-1",
        )}
      >
        {n}
      </span>
      {sentences && (
        <Input
          value={row.text}
          // Room over the limit, so a too long sentence is shown and flagged, not cut.
          maxLength={CHOICE_SORT_SENTENCE_MAX + 40}
          placeholder={t("admin.games.serEstar.item")}
          aria-label={t("admin.games.serEstar.itemLabel", { n })}
          aria-invalid={textInvalid}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(e) => onChange({ ...row, text: e.target.value })}
          className="col-span-3 col-start-1 row-start-2 sm:col-span-4 sm:col-start-2 sm:row-start-1"
        />
      )}
      <div
        role="radiogroup"
        aria-label={t(`admin.games.${i18nKey}.choiceLabel`, { n })}
        className={cn(
          "flex gap-1",
          sentences && "col-start-2 row-start-1 sm:row-start-2",
        )}
      >
        {choices.map((c) => {
          const selected = row.choice === c;
          return (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange({ ...row, choice: c })}
              className={cn(
                "h-9 flex-1 rounded-md border px-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? radioClass[c] : "bg-background hover:bg-accent/30",
                shown.includes("choice") && !row.choice && "border-destructive",
              )}
            >
              {choiceLabel(kind, c)}
            </button>
          );
        })}
      </div>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className={cn(
          "h-9 w-9 text-muted-foreground hover:text-destructive",
          sentences
            ? "col-start-3 row-start-1 sm:col-start-6"
            : "sm:order-last",
        )}
        onClick={onRemove}
        aria-label={t(`admin.games.${i18nKey}.removeItem`, { n })}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      {!sentences && (
        <Input
          value={row.text}
          maxLength={CHOICE_SORT_WORD_MAX + 10}
          placeholder={t("admin.games.genderSort.item")}
          aria-label={t("admin.games.genderSort.itemLabel", { n })}
          aria-invalid={textInvalid}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(e) => onChange({ ...row, text: e.target.value })}
          className="col-span-3 col-start-1 sm:col-span-1 sm:col-start-auto"
        />
      )}
      {sentences && (
        <div className="col-span-3 flex gap-1 sm:col-span-1 sm:col-start-3 sm:row-start-2">
          {(["serForm", "estarForm"] as const).map((field) => (
            <Input
              key={field}
              value={row[field]}
              maxLength={CHOICE_SORT_FORM_MAX + 10}
              placeholder={t(`admin.games.serEstar.${field}`)}
              aria-label={t(`admin.games.serEstar.${field}Label`, { n })}
              aria-invalid={shown.some((p) => p.startsWith("form"))}
              aria-describedby={invalid ? errorId : undefined}
              onChange={(e) => onChange({ ...row, [field]: e.target.value })}
              className="min-w-0 flex-1"
            />
          ))}
        </div>
      )}
      <Input
        value={row.hint}
        placeholder={t("admin.games.choiceSort.hint")}
        aria-label={t(`admin.games.${i18nKey}.hintLabel`, { n })}
        aria-invalid={shown.includes("hintLength")}
        aria-describedby={invalid ? errorId : undefined}
        maxLength={CHOICE_SORT_HINT_MAX + 10}
        onChange={(e) => onChange({ ...row, hint: e.target.value })}
        className={cn(
          "col-span-3 sm:col-span-1",
          sentences && "sm:col-start-4 sm:row-start-2",
        )}
      />
      <Input
        value={row.note}
        placeholder={t("admin.games.choiceSort.note")}
        aria-label={t(`admin.games.${i18nKey}.noteLabel`, { n })}
        aria-invalid={shown.includes("noteLength")}
        aria-describedby={invalid ? errorId : undefined}
        maxLength={CHOICE_SORT_NOTE_MAX + 20}
        onChange={(e) => onChange({ ...row, note: e.target.value })}
        className={cn(
          "col-span-3 sm:col-span-1",
          sentences && "sm:col-start-5 sm:row-start-2",
        )}
      />
      {invalid && (
        <p
          id={errorId}
          className={cn("col-span-3 text-sm text-destructive", "sm:col-span-6")}
        >
          {messages.join(" ")}
        </p>
      )}
    </li>
  );
}
