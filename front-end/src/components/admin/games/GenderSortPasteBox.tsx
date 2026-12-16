import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parsePastedWords, type PastedWords } from "@/lib/genderSort";

/**
 * Paste many words at once (spec 093): "el mapa", "la cometa (juguete)", one per line. Recognised
 * lines become rows; the others are listed so nothing is silently dropped.
 */
export function GenderSortPasteBox({
  onAdd,
}: {
  onAdd: (rows: PastedWords["rows"]) => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [result, setResult] = useState<{
    added: number;
    unrecognized: PastedWords["unrecognized"];
  } | null>(null);

  const add = () => {
    const parsed = parsePastedWords(text);
    if (parsed.rows.length > 0) onAdd(parsed.rows);
    setResult({ added: parsed.rows.length, unrecognized: parsed.unrecognized });
    setText(
      parsed.unrecognized.length > 0
        ? parsed.unrecognized.map((u) => u.text).join("\n")
        : "",
    );
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
      <Label htmlFor="gender-sort-paste" className="font-semibold">
        {t("admin.games.genderSort.pasteTitle")}
      </Label>
      <p id="gender-sort-paste-help" className="text-xs text-muted-foreground">
        {t("admin.games.genderSort.pasteHelp")}
      </p>
      <Textarea
        id="gender-sort-paste"
        value={text}
        rows={4}
        aria-describedby="gender-sort-paste-help"
        aria-label={t("admin.games.genderSort.pasteLabel")}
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
          {t("admin.games.genderSort.pasteAdd")}
        </Button>
        <div aria-live="polite" className="text-sm">
          {result && result.added > 0 && (
            <p>
              {t("admin.games.genderSort.pasteAdded", { count: result.added })}
            </p>
          )}
          {result && result.unrecognized.length > 0 && (
            <div className="text-destructive">
              <p>{t("admin.games.genderSort.pasteUnrecognized")}</p>
              <ul className="list-inside list-disc">
                {result.unrecognized.map((u) => (
                  <li key={u.line}>
                    {t("admin.games.genderSort.pasteLine", {
                      line: u.line,
                      text: u.text,
                    })}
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
