import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ImportProblem } from "@/lib/activityImport";

interface Props {
  problems: ImportProblem[];
}

/** Spec 090: every problem of a refused import document — where it is and why — copyable for Claude. */
export function ImportProblemList({ problems }: Props) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = problems.map((p) => `${p.path}: ${p.message}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="alert"
      className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-destructive">
          {t("activityImport.problemsTitle", { count: problems.length })}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void copy()}
        >
          <Copy className="mr-1 h-3.5 w-3.5" />
          {copied
            ? t("activityImport.problemsCopied")
            : t("activityImport.copyProblems")}
        </Button>
      </div>
      <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
        {problems.map((p, i) => (
          <li key={i} className="flex flex-wrap gap-x-2">
            <code className="rounded bg-muted px-1 font-mono text-xs leading-5">
              {p.path}
            </code>
            <span>{p.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
