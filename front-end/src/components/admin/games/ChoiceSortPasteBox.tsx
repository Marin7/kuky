import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  SORT_KINDS,
  parsePasted,
  type PastedItems,
  type SortKind,
} from "@/lib/choiceSort";

/**
 * Paste many items at once (specs 093, 094): "el mapa" or "ser: Madrid ___ grande.", one per line.
 * Recognised lines become rows; the others are listed with the reason, so nothing is silently
 * dropped.
 */
export function ChoiceSortPasteBox({
  kind,
  onAdd,
}: {
  kind: SortKind;
  onAdd: (rows: PastedItems["rows"]) => void;
}) {
  const { t } = useTranslation();
  const { i18nKey } = SORT_KINDS[kind];
  const [text, setText] = useState("");
  const [result, setResult] = useState<{
    added: number;
    unrecognized: PastedItems["unrecognized"];
  } | null>(null);
  const id = `choice-sort-paste-${kind}`;

  const add = () => {
    const parsed = parsePasted(kind, text);
    if (parsed.rows.length > 0) onAdd(parsed.rows);
    setResult({ added: parsed.rows.length, unrecognized: parsed.unrecognized });
    setText(parsed.unrecognized.map((u) => u.text).join("\n"));
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
      <Label htmlFor={id} className="font-semibold">
        {t(`admin.games.${i18nKey}.pasteTitle`)}
      </Label>
      <p id={`${id}-help`} className="text-xs text-muted-foreground">
        {t(`admin.games.${i18nKey}.pasteHelp`)}
      </p>
      <Textarea
        id={id}
        value={text}
        rows={4}
        aria-describedby={`${id}-help`}
        aria-label={t(`admin.games.${i18nKey}.pasteLabel`)}
        onChange={(e) => {
          setText(e.target.value);
          setResult(null);
        }}
        className="font-mono text-sm"
      />
      <div className="flex flex-wrap items-start gap-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={add}
          disabled={text.trim() === ""}
        >
          {t("admin.games.choiceSort.pasteAdd")}
        </Button>
        <div aria-live="polite" className="text-sm">
          {result && result.added > 0 && (
            <p>
              {t(`admin.games.${i18nKey}.pasteAdded`, { count: result.added })}
            </p>
          )}
          {result && result.unrecognized.length > 0 && (
            <div className="text-destructive">
              <p>{t("admin.games.choiceSort.pasteUnrecognized")}</p>
              <ul className="list-inside list-disc">
                {result.unrecognized.map((u) => (
                  <li key={u.line}>
                    {t("admin.games.choiceSort.pasteLine", {
                      line: u.line,
                      text: u.text,
                    })}{" "}
                    —{" "}
                    {u.reason === "prefix"
                      ? t(`admin.games.${i18nKey}.pasteReasonPrefix`)
                      : t("admin.games.choiceSort.pasteReasonGap")}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
