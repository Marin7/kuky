import { useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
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
  CHOICE_SORT_MAX_ITEMS,
  CHOICE_SORT_TOPIC_MAX,
  SORT_KINDS,
  validateRows,
  type AdminChoiceSortSet,
  type ChoiceSortDraft,
  type ChoiceSortInput,
  type SortKind,
} from "@/lib/choiceSort";
import { cn } from "@/lib/utils";
import { ChoiceSortPasteBox } from "./ChoiceSortPasteBox";
import { ChoiceSortItemRow } from "./ChoiceSortItemRow";

interface Props {
  kind: SortKind;
  /** The set being edited, or null to create one. */
  set: AdminChoiceSortSet | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Saves; resolves to an error message to show, or null when saved. */
  onSave: (input: ChoiceSortInput) => Promise<string | null>;
}

const collapse = (s: string) => s.trim().replace(/\s+/g, " ");

/** Create/edit dialog of a sorting set (specs 093, 094): topic, paste box and one row per item. */
export function ChoiceSortForm({
  kind,
  set,
  open,
  onOpenChange,
  onSave,
}: Props) {
  const { i18nKey } = SORT_KINDS[kind];
  const { t } = useTranslation();
  const nextKey = useRef(0);
  const newKey = () => `row-${nextKey.current++}`;
  const [topic, setTopic] = useState(set?.topic ?? "");
  const [rows, setRows] = useState<ChoiceSortDraft[]>(() =>
    (set?.items ?? []).map((w) => ({
      key: newKey(),
      id: w.id,
      text: w.text,
      choice: w.choice,
      hint: w.hint,
      note: w.note,
      serForm: w.serForm,
      estarForm: w.estarForm,
    })),
  );
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const check = useMemo(() => validateRows(kind, rows), [kind, rows]);
  const topicTooLong = collapse(topic).length > CHOICE_SORT_TOPIC_MAX;
  const invalid = !check.ok || topicTooLong;

  const change = (row: ChoiceSortDraft) => {
    setRows((rs) => rs.map((r) => (r.key === row.key ? row : r)));
    setTouched((s) => new Set(s).add(row.key));
    setServerError(null);
  };
  const remove = (key: string) => {
    setRows((rs) => rs.filter((r) => r.key !== key));
    setServerError(null);
  };
  const addEmpty = () =>
    setRows((rs) => [
      ...rs,
      {
        key: newKey(),
        text: "",
        choice: null,
        hint: "",
        note: "",
        serForm: "",
        estarForm: "",
      },
    ]);
  const addPasted = (
    pasted: {
      text: string;
      choice: ChoiceSortDraft["choice"];
      hint: string;
      serForm: string;
      estarForm: string;
    }[],
  ) => {
    const added = pasted.map((p) => ({ key: newKey(), ...p, note: "" }));
    setRows((rs) => [...rs, ...added]);
    // Pasted rows are checked at once, so problems show straight away.
    setTouched((s) => {
      const next = new Set(s);
      for (const r of added) next.add(r.key);
      return next;
    });
    setServerError(null);
  };

  const submit = async () => {
    setTried(true);
    if (invalid || saving) return;
    setSaving(true);
    setServerError(null);
    const error = await onSave({
      topic,
      items: rows.map((r) => ({
        id: r.id,
        text: r.text,
        choice: r.choice!,
        hint: r.hint,
        note: r.note,
        serForm: r.serForm,
        estarForm: r.estarForm,
      })),
    });
    setSaving(false);
    if (error) setServerError(error);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-5xl flex-col gap-0 p-0">
        <DialogHeader className="border-b p-6 pb-4">
          <DialogTitle>
            {set
              ? t(`admin.games.${i18nKey}.editTitle`)
              : t(`admin.games.${i18nKey}.createTitle`)}
          </DialogTitle>
          <DialogDescription>
            {t(`admin.games.${i18nKey}.description`)}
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
              <Label htmlFor="choice-sort-topic">
                {t("admin.games.choiceSort.topic")}
              </Label>
              <Input
                id="choice-sort-topic"
                value={topic}
                placeholder={t("admin.games.choiceSort.topicPlaceholder")}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setServerError(null);
                }}
                aria-invalid={topicTooLong}
                aria-describedby="choice-sort-topic-help"
                className="max-w-md"
              />
              <p
                id="choice-sort-topic-help"
                className={
                  topicTooLong
                    ? "text-sm text-destructive"
                    : "text-xs text-muted-foreground"
                }
              >
                {topicTooLong
                  ? t("admin.games.choiceSort.errors.topicTooLong")
                  : t("admin.games.choiceSort.topicHelp")}
              </p>
            </div>
            <ChoiceSortPasteBox kind={kind} onAdd={addPasted} />
            <h3 className="font-semibold">
              {t(`admin.games.${i18nKey}.itemsTitle`)}
            </h3>
            {rows.length > 0 && (
              <ol className="flex flex-col gap-2">
                {rows.map((row, i) => (
                  <ChoiceSortItemRow
                    key={row.key}
                    kind={kind}
                    row={row}
                    n={i + 1}
                    problems={check.rows[row.key] ?? []}
                    duplicateOf={check.duplicates[row.key] ?? []}
                    showProblems={tried || touched.has(row.key)}
                    onChange={change}
                    onRemove={() => remove(row.key)}
                  />
                ))}
              </ol>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addEmpty}
              disabled={rows.length >= CHOICE_SORT_MAX_ITEMS}
              className="gap-1 self-start"
            >
              <Plus aria-hidden className="h-4 w-4" />
              {t(`admin.games.${i18nKey}.addItem`)}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-background p-4 sm:px-6">
            <div className="text-sm" aria-live="polite">
              <span
                className={cn(
                  "font-semibold",
                  check.countProblem && tried && "text-destructive",
                )}
              >
                {t(`admin.games.${i18nKey}.count`, { count: rows.length })}
              </span>
              {check.countProblem && tried && (
                <span className="ml-2 text-destructive">
                  {t(`admin.games.${i18nKey}.errors.count`)}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t("admin.games.choiceSort.cancel")}
              </Button>
              <Button type="submit" disabled={saving || (tried && invalid)}>
                {t("admin.games.choiceSort.save")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
