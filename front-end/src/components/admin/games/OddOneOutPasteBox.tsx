import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  parsePastedGroups,
  type GroupDraft,
  type PastedGroups,
} from "@/lib/oddOneOut";

/**
 * Paste many groups at once (spec 095), one per line. Recognised lines become groups; the others
 * stay in the box, listed with the reason, so nothing is silently dropped.
 */
export function OddOneOutPasteBox({
  onAdd,
}: {
  onAdd: (groups: GroupDraft[]) => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [result, setResult] = useState<{
    added: number;
    rejected: PastedGroups["rejected"];
  } | null>(null);

  const add = () => {
    const parsed = parsePastedGroups(text);
    if (parsed.groups.length > 0) onAdd(parsed.groups);
    setResult({ added: parsed.groups.length, rejected: parsed.rejected });
    setText(parsed.rejected.map((r) => r.text).join("\n"));
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3">
      <Label htmlFor="odd-paste" className="font-semibold">
        {t("admin.games.oddOneOut.pasteTitle")}
      </Label>
      <p id="odd-paste-help" className="text-xs text-muted-foreground">
        {t("admin.games.oddOneOut.pasteHelp")}
      </p>
      <Textarea
        id="odd-paste"
        value={text}
        rows={4}
        aria-describedby="odd-paste-help"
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
          {t("admin.games.oddOneOut.pasteAdd")}
        </Button>
        <div aria-live="polite" className="text-sm">
          {result && result.added > 0 && (
            <p>
              {t("admin.games.oddOneOut.pasteAdded", { count: result.added })}
            </p>
          )}
          {result && result.rejected.length > 0 && (
            <div className="text-destructive">
              <p>{t("admin.games.oddOneOut.pasteUnrecognized")}</p>
              <ul className="list-inside list-disc">
                {result.rejected.map((r) => (
                  <li key={r.line}>
                    {t("admin.games.oddOneOut.pasteLine", {
                      line: r.line,
                      text: r.text,
                    })}{" "}
                    —{" "}
                    {r.reason === "count"
                      ? t("admin.games.oddOneOut.pasteReasonCount")
                      : t("admin.games.oddOneOut.pasteReasonMarker")}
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
