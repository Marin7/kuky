import { useTranslation } from "react-i18next";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { formatExamDate, type ExamSlotSummary } from "@/lib/exams";

/** Date, time (Romanian time) and classroom of one exam slot. */
export function ExamSlotDetails({ slot }: { slot: ExamSlotSummary }) {
  const { t } = useTranslation();
  return (
    <dl className="space-y-1 text-sm">
      <div className="flex items-center gap-1.5">
        <dt>
          <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
          <span className="sr-only">{t("exams.admin.date")}</span>
        </dt>
        <dd className="font-medium">{formatExamDate(slot.date)}</dd>
      </div>
      <div className="flex items-center gap-1.5">
        <dt>
          <Clock className="h-4 w-4 text-muted-foreground" aria-hidden />
          <span className="sr-only">{t("exams.admin.time")}</span>
        </dt>
        <dd>
          {slot.time}{" "}
          <span className="text-muted-foreground">
            ({t("exams.romanianTime")})
          </span>
        </dd>
      </div>
      <div className="flex items-center gap-1.5">
        <dt>
          <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden />
          <span className="sr-only">{t("exams.admin.classroom")}</span>
        </dt>
        <dd>{slot.classroom}</dd>
      </div>
    </dl>
  );
}
