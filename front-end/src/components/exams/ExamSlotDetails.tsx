import {
  EXAM_DATE_LOCALE,
  useExamTranslation,
} from "@/components/exams/useExamTranslation";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { formatExamDate, type ExamSlotSummary } from "@/lib/exams";

/** Date, time (Romanian time) and classroom of one exam slot. */
export function ExamSlotDetails({ slot }: { slot: ExamSlotSummary }) {
  const { t } = useExamTranslation();
  return (
    <dl className="space-y-1 text-sm">
      <div className="flex items-center gap-1.5">
        <dt>
          <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
          <span className="sr-only">{t("exams.public.date")}</span>
        </dt>
        <dd className="font-medium">
          {formatExamDate(slot.date, EXAM_DATE_LOCALE)}
        </dd>
      </div>
      <div className="flex items-center gap-1.5">
        <dt>
          <Clock className="h-4 w-4 text-muted-foreground" aria-hidden />
          <span className="sr-only">{t("exams.public.time")}</span>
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
          <span className="sr-only">{t("exams.public.classroom")}</span>
        </dt>
        <dd>{slot.classroom}</dd>
      </div>
    </dl>
  );
}
