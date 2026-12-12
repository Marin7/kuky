import { useTranslation } from "react-i18next";
import { Presentation } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** Spec 085, FR-020: marks a page whose draft is presented as a slide (Páginas dialog). */
export function PresentationBadge() {
  const { t } = useTranslation();
  return (
    <Badge variant="outline" className="gap-1 font-normal">
      <Presentation className="size-3" aria-hidden />
      {t("pagePresentation.badge")}
    </Badge>
  );
}
