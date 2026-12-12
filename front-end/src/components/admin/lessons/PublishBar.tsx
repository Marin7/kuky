import { useState, type ReactNode } from "react";
import { Eye, Send, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { LessonPageStatus } from "@/lib/lessonPages";
import { DiscardChangesDialog } from "./DiscardChangesDialog";
import { PageStatusBadge } from "./PageStatusBadge";

interface Props {
  status: LessonPageStatus;
  /** The builder has unsaved edits (or an arrangement save in flight): publishing and previewing wait. */
  blocked: boolean;
  /** Which action is running, if any. */
  busy: "publish" | "discard" | null;
  error: string | null;
  onPublish: () => void;
  onDiscard: () => void;
  /** Where "Vista previa" opens (a new tab). */
  previewHref: string;
  /** Spec 085: the Desplazamiento / Diapositiva switch, shown before the actions (regular lessons). */
  presentationSwitch?: ReactNode;
}

/**
 * The page builder's publication bar (spec 079): the page's state, **Publicar** (when there is
 * something to publish), **Descartar cambios** (only with unpublished changes) and **Vista previa**.
 * Publishing is refused while edits are unsaved, so what goes live is exactly what is saved.
 */
export function PublishBar({
  status,
  blocked,
  busy,
  error,
  onPublish,
  onDiscard,
  previewHref,
  presentationSwitch,
}: Props) {
  const { t } = useTranslation();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const nothingToPublish = status === "PUBLISHED";

  return (
    <div className="sticky top-0 z-20 -mx-2 mb-6 rounded-lg border bg-background/95 px-3 py-3 shadow-sm backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        <PageStatusBadge status={status} />
        <span className="text-xs text-muted-foreground">
          {t(`pagePublish.statusHint.${status}`)}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {presentationSwitch}
          {blocked ? (
            <Button variant="outline" size="sm" disabled>
              <Eye className="size-4" aria-hidden />
              {t("pagePublish.preview")}
            </Button>
          ) : (
            <Button variant="outline" size="sm" asChild>
              <a href={previewHref} target="_blank" rel="noopener">
                <Eye className="size-4" aria-hidden />
                {t("pagePublish.preview")}
              </a>
            </Button>
          )}
          {status === "CHANGED" && (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy !== null}
              onClick={() => setConfirmDiscard(true)}
            >
              <Undo2 className="size-4" aria-hidden />
              {t("pagePublish.discard")}
            </Button>
          )}
          <Button
            size="sm"
            disabled={nothingToPublish || blocked || busy !== null}
            onClick={onPublish}
          >
            <Send className="size-4" aria-hidden />
            {busy === "publish"
              ? t("pagePublish.publishing")
              : t("pagePublish.publish")}
          </Button>
        </div>
      </div>
      {blocked && !nothingToPublish && (
        <p className="mt-2 text-xs text-muted-foreground" role="status">
          {t("pagePublish.publishBlocked")}
        </p>
      )}
      {error && (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
      <DiscardChangesDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        dirty={blocked}
        onConfirm={() => {
          setConfirmDiscard(false);
          onDiscard();
        }}
      />
    </div>
  );
}
