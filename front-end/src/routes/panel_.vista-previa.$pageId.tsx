import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import { seo } from "@/lib/seo";
import { getMe } from "@/lib/auth";
import {
  getLessonPagePreview,
  type LessonPagePreview,
} from "@/lib/lessonPages";
import { BlockRenderer } from "@/components/lessons/BlockRenderer";
import {
  VocabularyAside,
  VocabularySection,
  PREVIEW_VOCABULARY_GRID,
} from "@/components/lessons/VocabularySection";
import { PageAudioProvider } from "@/components/lessons/PageAudioContext";
import { AudioMuteToggle } from "@/components/lessons/AudioMuteToggle";
import { pageHasAudio } from "@/lib/pageAudio";

export const Route = createFileRoute("/panel_/vista-previa/$pageId")({
  head: () => ({
    meta: seo({
      title: "Vista previa — Destino: Español",
      description: "Vista previa del borrador de una página de lección.",
      path: "/panel/vista-previa",
    }),
  }),
  component: PagePreviewRoute,
});

/**
 * Teacher-only "Vista previa" (spec 079): one page's saved draft, laid out like the student page.
 * Activities are checked in the browser against the draft; nothing is recorded (no progress, no
 * "Continuar", no page navigation).
 */
function PagePreviewRoute() {
  const { t } = useTranslation();
  const { pageId } = Route.useParams();
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [preview, setPreview] = useState<LessonPagePreview | null>(null);
  const [state, setState] = useState<
    "loading" | "ready" | "notFound" | "error"
  >("loading");

  useEffect(() => {
    getMe()
      .then((me) => {
        if (me.role !== "ADMIN") navigate({ to: "/" });
        else setAuthChecked(true);
      })
      .catch(() => navigate({ to: "/cuenta" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!authChecked) return;
    setState("loading");
    getLessonPagePreview(pageId)
      .then((p) => {
        setPreview(p);
        setState("ready");
      })
      .catch((e: { error?: string }) =>
        setState(e?.error === "LESSON_PAGE_NOT_FOUND" ? "notFound" : "error"),
      );
  }, [authChecked, pageId]);

  if (!authChecked) return null;
  const vocabulary = preview?.vocabulary ?? [];
  const hasVocabulary = state === "ready" && vocabulary.length > 0;

  return (
    // With vocabulary, wide screens put it right of the centred page column (see LESSON_VOCABULARY_GRID).
    <div className={hasVocabulary ? PREVIEW_VOCABULARY_GRID : undefined}>
      <div className="mx-auto w-full max-w-3xl px-6 py-16 xl:col-start-2">
        <div
          className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
          role="note"
        >
          <Eye className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">{t("pagePublish.previewBanner")}</span>
          <Link
            to="/panel/paginas/$pageId"
            params={{ pageId }}
            className="font-medium underline-offset-4 hover:underline"
          >
            {t("pagePublish.previewBack")}
          </Link>
        </div>

        {state === "loading" && (
          <p className="mt-8 animate-pulse text-sm text-muted-foreground">
            {t("common.loading")}
          </p>
        )}
        {state === "notFound" && (
          <p className="mt-8 text-muted-foreground">
            {t("pagePublish.previewNotFound")}
          </p>
        )}
        {state === "error" && (
          <p className="mt-8 text-sm text-destructive">
            {t("pagePublish.previewError")}
          </p>
        )}
        {state === "ready" && preview && (
          <PageAudioProvider>
            <div className="mt-8 flex items-start gap-3">
              <h1 className="flex-1 font-display text-3xl font-semibold break-words md:text-4xl">
                {preview.lessonTitle}
              </h1>
              {pageHasAudio(preview.blocks) && <AudioMuteToggle />}
            </div>
            <section className="mt-6 rounded-lg border bg-card p-6">
              <h2 className="font-display text-2xl font-semibold break-words">
                {preview.title}
              </h2>
              {preview.description && (
                <p className="mt-3 whitespace-pre-line text-muted-foreground break-words">
                  {preview.description}
                </p>
              )}
              <BlockRenderer blocks={preview.blocks} localChecks />
              <VocabularySection words={vocabulary} className="xl:hidden" />
            </section>
          </PageAudioProvider>
        )}
      </div>
      {hasVocabulary && (
        <VocabularyAside
          words={vocabulary}
          className="xl:col-start-3 xl:mt-16"
        />
      )}
    </div>
  );
}
