import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  GENDER_SORT_HINT_MAX,
  GENDER_SORT_NOTE_MAX,
  GENDER_SORT_WORD_MAX,
  articleLabel,
  type Article,
  type GenderSortDraft,
  type RowProblem,
} from "@/lib/genderSort";
import { cn } from "@/lib/utils";

const ARTICLES: Article[] = ["EL", "LA"];

interface Props {
  row: GenderSortDraft;
  /** 1-based number of the row in the form. */
  n: number;
  problems: RowProblem[];
  /** 1-based numbers of the rows this one repeats. */
  duplicateOf: number[];
  showProblems: boolean;
  onChange: (row: GenderSortDraft) => void;
  onRemove: () => void;
}

/** One word of the ¿El o la? form (spec 093): el/la, word, optional hint and note, remove. */
export function GenderSortWordRow({
  row,
  n,
  problems,
  duplicateOf,
  showProblems,
  onChange,
  onRemove,
}: Props) {
  const { t } = useTranslation();
  const shown = showProblems ? problems : [];
  const errorId = `gender-row-${row.key}-error`;
  const messages = shown.map((p) =>
    p === "duplicate"
      ? t("admin.games.genderSort.errors.duplicate", {
          rows: duplicateOf.join(", "),
        })
      : t(`admin.games.genderSort.errors.${p}`),
  );
  const invalid = shown.length > 0;

  return (
    <li
      className={cn(
        "grid grid-cols-[2rem_1fr_auto] items-start gap-x-2 gap-y-2 rounded-lg border bg-card p-2 sm:grid-cols-[2rem_6.5rem_minmax(8rem,1fr)_minmax(7rem,0.8fr)_minmax(9rem,1.2fr)_auto]",
        invalid && "border-destructive ring-1 ring-destructive",
      )}
    >
      <span
        aria-hidden
        className="flex h-9 items-center justify-center text-sm font-semibold text-muted-foreground"
      >
        {n}
      </span>
      <div
        role="radiogroup"
        aria-label={t("admin.games.genderSort.articleLabel", { n })}
        className="col-span-1 flex gap-1 sm:col-span-1"
      >
        {ARTICLES.map((a) => {
          const selected = row.article === a;
          return (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange({ ...row, article: a })}
              className={cn(
                "h-9 flex-1 rounded-md border text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? a === "EL"
                    ? "border-sky-500 bg-sky-500 text-white"
                    : "border-pink-500 bg-pink-500 text-white"
                  : "bg-background hover:bg-accent/30",
                shown.includes("article") &&
                  !row.article &&
                  "border-destructive",
              )}
            >
              {articleLabel(a)}
            </button>
          );
        })}
      </div>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="h-9 w-9 text-muted-foreground hover:text-destructive sm:order-last"
        onClick={onRemove}
        aria-label={t("admin.games.genderSort.removeWord", { n })}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      <Input
        value={row.word}
        maxLength={GENDER_SORT_WORD_MAX + 10}
        placeholder={t("admin.games.genderSort.word")}
        aria-label={t("admin.games.genderSort.wordLabel", { n })}
        aria-invalid={shown.some(
          (p) => p.startsWith("word") || p === "duplicate",
        )}
        aria-describedby={invalid ? errorId : undefined}
        onChange={(e) => onChange({ ...row, word: e.target.value })}
        className="col-span-3 col-start-1 sm:col-span-1 sm:col-start-auto"
      />
      <Input
        value={row.hint}
        placeholder={t("admin.games.genderSort.hint")}
        aria-label={t("admin.games.genderSort.hintLabel", { n })}
        aria-invalid={shown.includes("hintLength")}
        aria-describedby={invalid ? errorId : undefined}
        maxLength={GENDER_SORT_HINT_MAX + 10}
        onChange={(e) => onChange({ ...row, hint: e.target.value })}
        className="col-span-3 sm:col-span-1"
      />
      <Input
        value={row.note}
        placeholder={t("admin.games.genderSort.note")}
        aria-label={t("admin.games.genderSort.noteLabel", { n })}
        aria-invalid={shown.includes("noteLength")}
        aria-describedby={invalid ? errorId : undefined}
        maxLength={GENDER_SORT_NOTE_MAX + 20}
        onChange={(e) => onChange({ ...row, note: e.target.value })}
        className="col-span-3 sm:col-span-1"
      />
      {invalid && (
        <p
          id={errorId}
          className="col-span-3 text-sm text-destructive sm:col-span-6"
        >
          {messages.join(" ")}
        </p>
      )}
    </li>
  );
}
