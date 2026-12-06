import { CheckCircle2, CircleDot, PencilLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type { LessonPageStatus } from "@/lib/lessonPages";
import { cn } from "@/lib/utils";

const STYLES: Record<LessonPageStatus, string> = {
  DRAFT: "border-border bg-muted text-muted-foreground",
  PUBLISHED:
    "border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  CHANGED:
    "border-transparent bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
};

const ICONS = {
  DRAFT: PencilLine,
  PUBLISHED: CheckCircle2,
  CHANGED: CircleDot,
} as const;

/**
 * A lesson page's publication state (spec 079): Borrador, Publicada or Cambios sin publicar. The
 * icon and the label carry the meaning, so it never depends on colour alone.
 */
export function PageStatusBadge({
  status,
  className,
}: {
  status: LessonPageStatus;
  className?: string;
}) {
  const { t } = useTranslation();
  const Icon = ICONS[status];
  return (
    <Badge
      variant="outline"
      className={cn("gap-1 whitespace-nowrap", STYLES[status], className)}
      title={t(`pagePublish.statusHint.${status}`)}
    >
      <Icon className="size-3" aria-hidden />
      {t(`pagePublish.status.${status}`)}
    </Badge>
  );
}
