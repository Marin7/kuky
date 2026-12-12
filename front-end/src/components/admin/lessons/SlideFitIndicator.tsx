import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2, OctagonAlert } from "lucide-react";
import { fitLevel } from "@/lib/slide";

/**
 * Spec 085, FR-018: whether a slide page's content fits the slide, judged by the content shrink the
 * slide applies (independent of the screen, so learners get exactly this): fits; too tall — learners
 * see it smaller, at N %; far too tall (below 50 %) — shorten the page or use Desplazamiento.
 */
export function SlideFitIndicator({ shrink }: { shrink: number }) {
  const { t } = useTranslation();
  const level = fitLevel(shrink);
  const percent = Math.round(shrink * 100);
  return (
    <p
      role="status"
      className={`flex items-start gap-2 text-sm ${
        level === "fits"
          ? "text-emerald-700 dark:text-emerald-400"
          : level === "shrunk"
            ? "text-amber-700 dark:text-amber-400"
            : "font-medium text-destructive"
      }`}
    >
      {level === "fits" ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : level === "shrunk" ? (
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : (
        <OctagonAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      )}
      <span>{t(`pagePresentation.${level}`, { percent })}</span>
    </p>
  );
}
