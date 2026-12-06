import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type { LessonKind } from "@/lib/lessons";

/** Small "Teoría" marker for theory lessons; renders nothing for regular ones. */
export function LessonKindBadge({ kind }: { kind: LessonKind }) {
  const { t } = useTranslation();
  if (kind !== "THEORY") return null;
  return <Badge variant="secondary">{t("lessonView.theoryBadge")}</Badge>;
}
