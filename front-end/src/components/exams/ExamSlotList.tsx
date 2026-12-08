import {
  EXAM_DATE_LOCALE,
  useExamTranslation,
} from "@/components/exams/useExamTranslation";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { formatExamDate, type PublicExamSlot } from "@/lib/exams";
import { cn } from "@/lib/utils";

interface ExamSlotListProps {
  slots: PublicExamSlot[];
  selectedId: string | null;
  onSelect: (slot: PublicExamSlot) => void;
  /** Hidden from the list (e.g. the student's current slot when moving). */
  excludeSlotId?: string;
}

/**
 * Upcoming exam slots grouped by day. Shows only aggregate seat counts — never
 * anything about who registered (FR-004). Full slots are visible but not selectable.
 */
export function ExamSlotList({
  slots,
  selectedId,
  onSelect,
  excludeSlotId,
}: ExamSlotListProps) {
  const { t } = useExamTranslation();
  const visible = slots.filter((s) => s.id !== excludeSlotId);
  const days = groupByDate(visible);

  return (
    <div className="space-y-6">
      {days.map(([date, daySlots]) => (
        <section key={date}>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
            {formatExamDate(date, EXAM_DATE_LOCALE)}
          </h3>
          <ul className="mt-2 grid gap-2">
            {daySlots.map((slot) => {
              const full = slot.seatsLeft <= 0;
              const selected = slot.id === selectedId;
              return (
                <li key={slot.id}>
                  <button
                    type="button"
                    disabled={full}
                    aria-pressed={selected}
                    onClick={() => onSelect(slot)}
                    className={cn(
                      "w-full rounded-xl border bg-card p-4 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      full
                        ? "cursor-not-allowed opacity-60"
                        : "hover:border-primary/60",
                      selected && "border-primary ring-1 ring-primary",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 whitespace-nowrap font-medium">
                        <Clock
                          className="h-4 w-4 text-muted-foreground"
                          aria-hidden
                        />
                        {slot.time}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({t("exams.romanianTime")})
                        </span>
                      </span>
                      <span
                        className={cn(
                          "whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
                          full
                            ? "bg-muted text-muted-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {full
                          ? t("exams.public.full")
                          : t("exams.public.seatsLeft", {
                              count: slot.seatsLeft,
                            })}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" aria-hidden />
                      {slot.classroom}
                    </p>
                    {selected && (
                      <p className="mt-2 text-xs font-semibold text-primary">
                        {t("exams.public.chosen")}
                      </p>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function groupByDate(slots: PublicExamSlot[]): [string, PublicExamSlot[]][] {
  const byDate = new Map<string, PublicExamSlot[]>();
  for (const slot of slots) {
    const list = byDate.get(slot.date) ?? [];
    list.push(slot);
    byDate.set(slot.date, list);
  }
  return [...byDate.entries()];
}
