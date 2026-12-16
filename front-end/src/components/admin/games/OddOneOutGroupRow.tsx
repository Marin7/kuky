import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ODD_ONE_OUT_EXPLANATION_MAX,
  type GroupDraft,
  type GroupProblem,
} from "@/lib/oddOneOut";

/** One group of the form (spec 095): four items, which of them is the intruder, explanation. */
export function OddOneOutGroupRow({
  group,
  n,
  problems,
  showProblems,
  onChange,
  onRemove,
}: {
  group: GroupDraft;
  n: number;
  problems: GroupProblem[];
  showProblems: boolean;
  onChange: (g: GroupDraft) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const shown = showProblems ? problems : [];
  const errorId = `odd-group-${group.key}-errors`;
  const badItem = (i: number) =>
    shown.some((p) => "item" in p && p.item === i + 1);

  const message = (p: GroupProblem) => {
    switch (p.code) {
      case "duplicate":
        return t("admin.games.oddOneOut.errors.duplicate", {
          first: p.first,
          item: p.item,
        });
      case "noIntruder":
        return t("admin.games.oddOneOut.errors.noIntruder");
      case "explanationTooLong":
        return t("admin.games.oddOneOut.errors.explanationTooLong");
      default:
        return t(`admin.games.oddOneOut.errors.${p.code}`, { item: p.item });
    }
  };

  return (
    <li className="rounded-lg border p-3">
      <fieldset aria-describedby={shown.length > 0 ? errorId : undefined}>
        <legend className="sr-only">
          {t("admin.games.oddOneOut.groupLabel", { n })}
        </legend>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span aria-hidden className="text-sm font-semibold">
            {t("admin.games.oddOneOut.groupLabel", { n })}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={onRemove}
            aria-label={t("admin.games.oddOneOut.removeGroup", { n })}
          >
            <Trash2 aria-hidden className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {group.items.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name={`odd-intruder-${group.key}`}
                checked={group.intruderIndex === i}
                onChange={() => onChange({ ...group, intruderIndex: i })}
                aria-label={t("admin.games.oddOneOut.intruderLabel", {
                  n,
                  item: i + 1,
                })}
                className="h-4 w-4 shrink-0 accent-primary"
              />
              <Input
                value={item.text}
                onChange={(e) =>
                  onChange({
                    ...group,
                    items: group.items.map((x, k) =>
                      k === i ? { ...x, text: e.target.value } : x,
                    ),
                  })
                }
                aria-label={t("admin.games.oddOneOut.itemLabel", {
                  n,
                  item: i + 1,
                })}
                aria-invalid={badItem(i)}
              />
            </div>
          ))}
        </div>
        <Input
          value={group.explanation}
          onChange={(e) => onChange({ ...group, explanation: e.target.value })}
          placeholder={t("admin.games.oddOneOut.explanation")}
          aria-label={t("admin.games.oddOneOut.explanationLabel", { n })}
          aria-invalid={shown.some((p) => p.code === "explanationTooLong")}
          className="mt-2"
        />
        {group.explanation.length > ODD_ONE_OUT_EXPLANATION_MAX - 40 && (
          <p className="mt-1 text-xs text-muted-foreground">
            {group.explanation.length} / {ODD_ONE_OUT_EXPLANATION_MAX}
          </p>
        )}
        {shown.length > 0 && (
          <ul id={errorId} className="mt-2 text-sm text-destructive">
            {shown.map((p, i) => (
              <li key={i}>{message(p)}</li>
            ))}
          </ul>
        )}
      </fieldset>
    </li>
  );
}
