import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type { ImportSummary } from "@/lib/activityImport";

interface Props {
  summary: ImportSummary;
  blockCount: number;
}

/** Spec 090: what an import will create, in readable form, before the teacher confirms. */
export function ActivityImportSummary({ summary, blockCount }: Props) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3 rounded-md border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">
          {t(`activityImport.kinds.${summary.kind}`)}
        </Badge>
        <span className="text-muted-foreground">
          {t("activityImport.willCreate", { count: blockCount })}
        </span>
      </div>
      {summary.prompt && <p className="font-medium">{summary.prompt}</p>}
      <div>
        <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
          {t("activityImport.answerKey")}
        </p>
        <ul className="space-y-0.5">
          {summary.lines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
        {summary.notes.length > 0 && (
          <p className="mt-1 text-muted-foreground">
            {t("activityImport.distractors", {
              items: summary.notes.join(" · "),
            })}
          </p>
        )}
      </div>
      {summary.explanation && (
        <p className="text-muted-foreground">
          <span className="font-medium">
            {t("activityImport.explanation")}:
          </span>{" "}
          {summary.explanation}
        </p>
      )}
      <div>
        <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
          {t("activityImport.layout")}
        </p>
        {summary.explicitLayout ? (
          <ul className="space-y-0.5">
            {summary.rows.map((row, i) => (
              <li key={i}>
                {i + 1}. {row.join("  |  ")}
              </li>
            ))}
          </ul>
        ) : (
          <p>{t("activityImport.defaultLayout")}</p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {t("activityImport.mediaNote")}
      </p>
    </div>
  );
}
