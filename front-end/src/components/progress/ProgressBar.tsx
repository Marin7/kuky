import { CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/**
 * A learner's progress over some pages (spec 078): a bar, "X de Y páginas" and a completed mark
 * once everything is done. With no pages it renders nothing, or "Sin contenido todavía" when
 * `showNoContent` is set.
 */
export function ProgressBar({
  completed,
  total,
  size = "md",
  showNoContent = false,
  className,
}: {
  completed: number;
  total: number;
  size?: "sm" | "md";
  showNoContent?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  if (total <= 0) {
    return showNoContent ? (
      <p className={cn("text-xs text-muted-foreground", className)}>
        {t("progress.noContent")}
      </p>
    ) : null;
  }
  const done = completed >= total;
  const percent = Math.round((Math.min(completed, total) / total) * 100);
  return (
    <div className={cn("space-y-1.5", className)}>
      <Progress
        value={percent}
        aria-label={t("progress.label", { completed, total })}
        className={size === "sm" ? "h-1.5" : "h-2.5"}
      />
      <p
        className={cn(
          "flex items-center gap-1.5 text-muted-foreground",
          size === "sm" ? "text-xs" : "text-sm",
        )}
      >
        {done && (
          <>
            <CheckCircle2
              className="h-4 w-4 text-green-600"
              aria-hidden="true"
            />
            <span className="font-medium text-green-700">
              {t("progress.completed")}
            </span>
            <span aria-hidden="true">·</span>
          </>
        )}
        {t("progress.pages", { completed, total })}
      </p>
    </div>
  );
}
