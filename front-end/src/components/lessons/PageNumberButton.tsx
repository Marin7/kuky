import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

/** One page-number button of a lesson's page navigation; completed pages carry a small check. */
export function PageNumberButton({
  n,
  active,
  completed,
  onClick,
}: {
  n: number;
  active: boolean;
  completed: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  const label = completed
    ? `${t("lessonView.goToPage", { n })} — ${t("lessonView.pageCompleted", { n })}`
    : t("lessonView.goToPage", { n });
  return (
    <Button
      variant={active ? "default" : "outline"}
      size="sm"
      className="h-8 min-w-8 gap-1 px-2.5"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
    >
      {n}
      {completed && (
        <Check
          className={active ? "h-3.5 w-3.5" : "h-3.5 w-3.5 text-green-600"}
          aria-hidden="true"
        />
      )}
    </Button>
  );
}
