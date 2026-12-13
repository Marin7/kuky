import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ClipboardCopy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ACTIVITY_IMPORT_MAX_LENGTH,
  checkActivityImport,
  fetchActivityImportInstructions,
  importActivity,
  localJsonError,
  summarizeImport,
  type ImportError,
  type ImportProblem,
  type ImportSummary,
} from "@/lib/activityImport";
import type { AdminPageBlock } from "@/lib/pageBlocks";
import { ImportProblemList } from "./ImportProblemList";
import { ActivityImportSummary } from "./ActivityImportSummary";

interface Props {
  pageId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the page's blocks after a successful import. */
  onImported: (blocks: AdminPageBlock[]) => void;
}

/** The text that passed the server's check, with what it will create. */
interface Checked {
  text: string;
  blockCount: number;
  summary: ImportSummary | null;
}

/**
 * Spec 090: paste a "kuky-activity" JSON document, **Revisar** it (the server's dry run), read the summary,
 * then **Crear**. The text is kept after any failure so it can be corrected (or sent back to Claude).
 */
export function ActivityImportDialog({
  pageId,
  open,
  onOpenChange,
  onImported,
}: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [problems, setProblems] = useState<ImportProblem[]>([]);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copyState, setCopyState] = useState<
    "idle" | "copied" | "manual" | "failed"
  >("idle");
  /** The instructions, loaded when the dialog opens so the click can copy them at once. */
  const [instructions, setInstructions] = useState<string | null>(null);

  useEffect(() => {
    if (!open || instructions !== null) return;
    let cancelled = false;
    fetchActivityImportInstructions()
      .then((value) => {
        if (!cancelled) setInstructions(value);
      })
      .catch(() => undefined); // retried by the copy button
    return () => {
      cancelled = true;
    };
  }, [open, instructions]);

  const tooLong = text.length > ACTIVITY_IMPORT_MAX_LENGTH;
  const jsonError = useMemo(() => localJsonError(text), [text]);
  const reviewing = checked !== null && checked.text === text;

  const reset = () => {
    setProblems([]);
    setChecked(null);
    setError(null);
  };

  const close = (value: boolean) => {
    if (busy) return;
    if (!value) {
      setText("");
      reset();
      setCopyState("idle");
    }
    onOpenChange(value);
  };

  const failure = (e: unknown) => {
    const err = e as ImportError;
    if (err && Array.isArray(err.problems) && err.problems.length > 0) {
      setProblems(err.problems);
    } else {
      setError(err?.message || t("activityImport.genericError"));
    }
  };

  const review = async () => {
    reset();
    setBusy(true);
    try {
      const result = await checkActivityImport(pageId, text);
      if (result.problems.length > 0) {
        setProblems(result.problems);
      } else {
        setChecked({
          text,
          blockCount: result.blockCount,
          summary: summarizeImport(text),
        });
      }
    } catch (e) {
      failure(e);
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const blocks = await importActivity(pageId, text);
      onImported(blocks);
      setBusy(false);
      close(false);
      return;
    } catch (e) {
      setChecked(null);
      failure(e);
    }
    setBusy(false);
  };

  // Some browsers refuse clipboard writes (e.g. after a network wait): then the text is shown, selected,
  // for a manual copy.
  const copyInstructions = async () => {
    let value = instructions;
    if (value === null) {
      try {
        value = await fetchActivityImportInstructions();
        setInstructions(value);
      } catch {
        setCopyState("failed");
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopyState("copied");
    } catch {
      setCopyState("manual");
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("activityImport.title")}</DialogTitle>
          <DialogDescription>
            {t("activityImport.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyInstructions()}
          >
            <ClipboardCopy className="mr-2 h-4 w-4" />
            {t("activityImport.copyInstructions")}
          </Button>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {copyState === "copied"
              ? t("activityImport.instructionsCopied")
              : copyState === "manual"
                ? t("activityImport.instructionsManual")
                : copyState === "failed"
                  ? t("activityImport.instructionsFailed")
                  : t("activityImport.instructionsHint")}
          </span>
        </div>

        {copyState === "manual" && instructions !== null && (
          <Textarea
            readOnly
            autoFocus
            value={instructions}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={t("activityImport.copyInstructions")}
            className="h-40 font-mono text-xs"
          />
        )}

        {reviewing && checked ? (
          checked.summary ? (
            <ActivityImportSummary
              summary={checked.summary}
              blockCount={checked.blockCount}
            />
          ) : (
            <p className="text-sm">
              {t("activityImport.willCreate", { count: checked.blockCount })}
            </p>
          )
        ) : (
          <div className="space-y-2">
            <Label htmlFor="activity-import-text">
              {t("activityImport.label")}
            </Label>
            <Textarea
              id="activity-import-text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                reset();
              }}
              placeholder={t("activityImport.placeholder")}
              className="min-h-64 font-mono text-xs"
              spellCheck={false}
              disabled={busy}
            />
            {tooLong ? (
              <p className="text-sm text-destructive">
                {t("activityImport.tooLong", {
                  max: ACTIVITY_IMPORT_MAX_LENGTH,
                })}
              </p>
            ) : (
              jsonError && (
                <p className="text-xs text-muted-foreground">
                  {t("activityImport.notJsonYet", { detail: jsonError })}
                </p>
              )
            )}
          </div>
        )}

        {problems.length > 0 && <ImportProblemList problems={problems} />}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter className="gap-2">
          {reviewing ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setChecked(null)}
                disabled={busy}
              >
                {t("activityImport.backToEdit")}
              </Button>
              <Button
                type="button"
                onClick={() => void create()}
                disabled={busy}
              >
                {busy
                  ? t("activityImport.creating")
                  : t("activityImport.create")}
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => close(false)}
                disabled={busy}
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="button"
                onClick={() => void review()}
                disabled={busy || !text.trim() || tooLong}
              >
                {busy
                  ? t("activityImport.checking")
                  : t("activityImport.review")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
