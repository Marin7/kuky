import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";

/** Discreet "Completada" mark on a lesson page the learner has already completed. */
export function CompletedBadge() {
  const { t } = useTranslation();
  return (
    <Badge
      variant="outline"
      className="gap-1 border-green-600/40 text-green-700 font-normal align-middle"
    >
      <Check className="h-3.5 w-3.5" aria-hidden="true" />
      {t("lessonView.completed")}
    </Badge>
  );
}
