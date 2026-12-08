import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useExamTranslation } from "@/components/exams/useExamTranslation";
import { ExamSlotList } from "@/components/exams/ExamSlotList";
import { ExamRegistrationForm } from "@/components/exams/ExamRegistrationForm";
import { getExamSlots, type PublicExamSlot } from "@/lib/exams";
import { seo } from "@/lib/seo";

// Hidden page for Paula's university students (specs/058-exam-registration):
// linked from nowhere on the site, excluded from robots.txt / sitemap, and noindex.
export const Route = createFileRoute("/examenes")({
  head: () => ({
    meta: [
      ...seo({
        title: "Înscriere la examen — Destino: Español",
        path: "/examenes",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ExamenesPage,
});

function ExamenesPage() {
  const { t } = useExamTranslation();
  const [slots, setSlots] = useState<PublicExamSlot[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadSlots = useCallback(() => {
    getExamSlots()
      .then((data) => {
        setSlots(data);
        setLoadError(false);
      })
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const selected = slots?.find((s) => s.id === selectedId) ?? null;
  const selectable = selected && selected.seatsLeft > 0 ? selected : null;

  return (
    <div lang="ro" className="mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-16">
      <h1 className="font-display text-3xl font-semibold text-primary md:text-4xl">
        {t("exams.public.title")}
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        {t("exams.public.intro")}
      </p>

      <div className="mt-8">
        {loadError ? (
          <p role="alert" className="text-destructive">
            {t("exams.public.loadError")}
          </p>
        ) : slots === null ? (
          <p className="text-muted-foreground">{t("exams.public.loading")}</p>
        ) : slots.length === 0 ? (
          <p className="rounded-2xl border bg-card p-6 text-muted-foreground">
            {t("exams.public.empty")}
          </p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,22rem)]">
            <ExamSlotList
              slots={slots}
              selectedId={selectedId}
              onSelect={(slot) => setSelectedId(slot.id)}
            />
            <div className="lg:sticky lg:top-24 lg:self-start">
              <ExamRegistrationForm
                slot={selectable}
                onSlotsChanged={loadSlots}
                onReset={() => setSelectedId(null)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
