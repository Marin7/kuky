import { useCallback, useEffect, useState } from "react";
import {
  Link,
  createFileRoute,
  useBlocker,
  useNavigate,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { seo } from "@/lib/seo";
import { getMe } from "@/lib/auth";
import {
  discardLessonPageChanges,
  getLessonPage,
  publishLessonPage,
  type AdminLessonPage,
} from "@/lib/lessonPages";
import { PageContentEditor } from "@/components/admin/lessons/PageContentEditor";
import { PageDetailsForm } from "@/components/admin/lessons/PageDetailsForm";
import { PublishBar } from "@/components/admin/lessons/PublishBar";
import { VocabularyEditor } from "@/components/admin/lessons/VocabularyEditor";

export const Route = createFileRoute("/panel_/paginas/$pageId")({
  head: () => ({
    meta: seo({
      title: "Contenido de la página — Destino: Español",
      description: "Edita el contenido de una página de lección.",
      path: "/panel/paginas/contenido",
    }),
  }),
  component: PageContentRoute,
});

function PageContentRoute() {
  const { t } = useTranslation();
  const { pageId } = Route.useParams();
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [page, setPage] = useState<AdminLessonPage | null>(null);
  const [state, setState] = useState<
    "loading" | "ready" | "notFound" | "error"
  >("loading");
  const [blocksDirty, setBlocksDirty] = useState(false);
  const [detailsDirty, setDetailsDirty] = useState(false);
  const [vocabularyDirty, setVocabularyDirty] = useState(false);
  const handleBlocksDirty = useCallback(
    (value: boolean) => setBlocksDirty(value),
    [],
  );
  const handleDetailsDirty = useCallback(
    (value: boolean) => setDetailsDirty(value),
    [],
  );
  // Spec 084: unsaved vocabulary rows count too (leave-page guard, Publicar disabled).
  const handleVocabularyDirty = useCallback(
    (value: boolean) => setVocabularyDirty(value),
    [],
  );
  const dirty = blocksDirty || detailsDirty || vocabularyDirty;
  // Publication (spec 079): which action is running, its error, and a key that remounts the
  // editors after a discard so they show the restored draft.
  const [busy, setBusy] = useState<"publish" | "discard" | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // After any block save the draft may differ from the published version: re-read the page's
  // status from the server (the details form keeps its own edits; only status fields change).
  const refreshStatus = useCallback(() => {
    getLessonPage(pageId)
      .then((p) =>
        setPage((current) =>
          current
            ? { ...current, status: p.status, publishedAt: p.publishedAt }
            : p,
        ),
      )
      .catch(() => {});
  }, [pageId]);

  const handlePublish = async () => {
    if (dirty) return;
    setBusy("publish");
    setPublishError(null);
    try {
      setPage(await publishLessonPage(pageId));
    } catch {
      setPublishError(t("pagePublish.publishError"));
    } finally {
      setBusy(null);
    }
  };

  const handleDiscard = async () => {
    setBusy("discard");
    setPublishError(null);
    try {
      const restored = await discardLessonPageChanges(pageId);
      setBlocksDirty(false);
      setDetailsDirty(false);
      setVocabularyDirty(false);
      setPage(restored);
      setReloadKey((k) => k + 1);
    } catch {
      setPublishError(t("pagePublish.discardError"));
    } finally {
      setBusy(null);
    }
  };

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
    getLessonPage(pageId)
      .then((p) => {
        setPage(p);
        setState("ready");
      })
      .catch((e: { error?: string }) =>
        setState(e?.error === "LESSON_PAGE_NOT_FOUND" ? "notFound" : "error"),
      );
  }, [authChecked, pageId]);

  // Unsaved changes: warn on in-app navigation and on reload/close.
  useBlocker({
    shouldBlockFn: () => dirty && !window.confirm(t("pageBlocks.unsaved")),
    enableBeforeUnload: () => dirty,
    disabled: !dirty,
  });

  if (!authChecked) return null;

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link
        to="/panel"
        search={{ tab: "lessons" } as never}
        className="text-sm font-medium text-primary hover:underline"
      >
        ← {t("pageBlocks.back")}
      </Link>

      {state === "loading" && (
        <p className="mt-8 animate-pulse text-sm text-muted-foreground">
          {t("common.loading")}
        </p>
      )}
      {state === "notFound" && (
        <p className="mt-8 text-muted-foreground">{t("pageBlocks.notFound")}</p>
      )}
      {state === "error" && (
        <p className="mt-8 text-sm text-destructive">
          {t("pageBlocks.loadError")}
        </p>
      )}
      {state === "ready" && page && (
        <>
          <p className="mt-8 text-sm text-muted-foreground">
            {t("pageBlocks.editorTitle")} · {page.position}
          </p>
          <h1 className="mb-4 font-display text-3xl font-semibold break-words">
            {page.title}
          </h1>
          <PublishBar
            status={page.status}
            blocked={dirty}
            busy={busy}
            error={publishError}
            onPublish={handlePublish}
            onDiscard={handleDiscard}
            previewHref={`/panel/vista-previa/${pageId}`}
          />
          <PageDetailsForm
            key={`details-${reloadKey}`}
            page={page}
            onSaved={setPage}
            onDirtyChange={handleDetailsDirty}
          />
          <h2 className="mb-4 mt-10 font-display text-2xl font-semibold">
            {t("pageBlocks.contentHeading")}
          </h2>
          <PageContentEditor
            key={`content-${reloadKey}`}
            pageId={pageId}
            onContentSaved={refreshStatus}
            onDirtyChange={handleBlocksDirty}
          />
          <VocabularyEditor
            key={`vocabulary-${reloadKey}`}
            pageId={pageId}
            words={page.vocabulary ?? []}
            onSaved={(saved) =>
              // Only the vocabulary and the publication state change: the details form keeps
              // its own (possibly unsaved) edits.
              setPage((current) =>
                current
                  ? {
                      ...current,
                      vocabulary: saved.vocabulary,
                      status: saved.status,
                      publishedAt: saved.publishedAt,
                    }
                  : saved,
              )
            }
            onDirtyChange={handleVocabularyDirty}
          />
        </>
      )}
    </div>
  );
}
