import { createFileRoute } from "@tanstack/react-router";
import { useExamTranslation } from "@/components/exams/useExamTranslation";
import { ExamManageView } from "@/components/exams/ExamManageView";
import { seo } from "@/lib/seo";

// A student's personal exam-registration link (sent only by email). noindex, and
// no-referrer so the token in the URL never leaks to another site.
export const Route = createFileRoute("/examenes_/gestionar/$token")({
  head: () => ({
    meta: [
      // Canonical points at /examenes, never at the tokenised URL.
      ...seo({ title: "Înscrierea ta — Destino: Español", path: "/examenes" }),
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: GestionarInscripcionPage,
});

function GestionarInscripcionPage() {
  const { t } = useExamTranslation();
  const { token } = Route.useParams();
  return (
    <div lang="ro" className="mx-auto max-w-3xl px-4 py-12 sm:px-6 md:py-16">
      <h1 className="mb-6 font-display text-3xl font-semibold text-primary">
        {t("exams.manage.title")}
      </h1>
      <ExamManageView token={token} />
    </div>
  );
}
