import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getLessonPagePreview,
  type LessonPagePreview,
} from "@/lib/lessonPages";
import { BlockRenderer } from "@/components/lessons/BlockRenderer";
import { PageAudioProvider } from "@/components/lessons/PageAudioContext";
import { SlideStage, type SlideFit } from "@/components/lessons/SlideStage";
import { SlideFitIndicator } from "./SlideFitIndicator";

interface Props {
  pageId: string;
  /** Bumped by the builder after every successful save: the preview reloads the saved draft. */
  refreshKey: number;
}

/**
 * Spec 085, FR-018: the page builder's live picture of a slide page — the saved DRAFT drawn in a
 * 16:9 slide exactly as learners will see it (smaller), with the fit indicator. For looking and trying
 * the activities (checked locally); blocks are still edited in the list. While it reloads the previous
 * picture stays, so it does not flicker on every save.
 */
export function SlidePreviewPanel({ pageId, refreshKey }: Props) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<LessonPagePreview | null>(null);
  const [failed, setFailed] = useState(false);
  const [shrink, setShrink] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    getLessonPagePreview(pageId)
      .then((p) => {
        if (!alive) return;
        setPreview(p);
        setFailed(false);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [pageId, refreshKey]);

  const handleFit = useCallback((fit: SlideFit) => setShrink(fit.shrink), []);

  return (
    <section
      className="space-y-2"
      aria-label={t("pagePresentation.previewHeading")}
    >
      <h2 className="font-display text-lg font-semibold">
        {t("pagePresentation.previewHeading")}
      </h2>
      {failed && !preview && (
        <p className="text-sm text-muted-foreground">
          {t("pagePresentation.previewError")}
        </p>
      )}
      {preview && (
        <>
          <div className="aspect-video w-full">
            <PageAudioProvider>
              <SlideStage active onFit={handleFit} className="h-full w-full">
                <h2 className="font-display text-xl font-semibold break-words md:text-2xl">
                  {preview.title}
                </h2>
                {preview.description && (
                  <p className="mt-3 whitespace-pre-line text-muted-foreground break-words">
                    {preview.description}
                  </p>
                )}
                <BlockRenderer blocks={preview.blocks} localChecks />
              </SlideStage>
            </PageAudioProvider>
          </div>
          {shrink !== null && <SlideFitIndicator shrink={shrink} />}
        </>
      )}
    </section>
  );
}
