import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Pencil, RefreshCw, Trash2, Upload, X } from "lucide-react";
import type { ApiError } from "@/lib/lessons";
import { formatBytes } from "@/lib/lessonImages";
import {
  LESSON_AUDIO_ACCEPT,
  deleteLessonAudio,
  formatDuration,
  lessonAudioFileProblem,
  listLessonAudio,
  measureDurationMs,
  renameLessonAudio,
  replaceLessonAudioFile,
  uploadLessonAudio,
  type LessonAudio,
  type LessonAudioPage,
} from "@/lib/lessonAudio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AudioClipPlayButton } from "./AudioClipPlayButton";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the chosen clip — an existing one, or a freshly uploaded one. */
  onSelect: (audio: LessonAudio) => void;
}

const NAME_MAX_LENGTH = 100;

/**
 * The audio library (spec 081): listen to, pick, upload, rename, replace the recording of, or delete
 * library clips. Reached only from the button and flip card editors. Clips play through the builder's
 * page audio player, so only one sounds at a time.
 */
export function AudioLibraryDialog({ open, onOpenChange, onSelect }: Props) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LessonAudioPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<LessonAudio | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(
    null,
  );
  const uploadInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<LessonAudio | null>(null);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const result = await listLessonAudio(p);
      setData(result);
      setPage(result.page);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setError(null);
      setRenaming(null);
      void load(1);
    }
  }, [open, load]);

  const problemMessage = (file: File): string | null => {
    const problem = lessonAudioFileProblem(file);
    return problem ? t(`lessonAudio.${problem}`) : null;
  };

  const apiMessage = (e: unknown, fallback: string) => {
    const err = e as ApiError | undefined;
    return err?.message || fallback;
  };

  const onUpload = async (file: File | undefined) => {
    if (uploadInput.current) uploadInput.current.value = "";
    if (!file) return;
    const problem = problemMessage(file);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      const audio = await uploadLessonAudio(
        file,
        await measureDurationMs(file),
      );
      onSelect(audio);
      onOpenChange(false);
    } catch (e) {
      setError(apiMessage(e, t("lessonAudio.uploadError")));
    } finally {
      setBusy(false);
    }
  };

  const onReplace = async (file: File | undefined) => {
    const target = replaceTarget.current;
    if (replaceInput.current) replaceInput.current.value = "";
    if (!file || !target) return;
    const problem = problemMessage(file);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await replaceLessonAudioFile(
        target.id,
        file,
        await measureDurationMs(file),
      );
      await load(page);
    } catch (e) {
      setError(apiMessage(e, t("lessonAudio.replaceError")));
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    const target = renaming;
    if (!target) return;
    const name = target.name.trim();
    if (name === "") return setError(t("lessonAudio.nameRequired"));
    setBusy(true);
    setError(null);
    try {
      await renameLessonAudio(target.id, name);
      setRenaming(null);
      await load(page);
    } catch (e) {
      setError(apiMessage(e, t("lessonAudio.renameError")));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    const audio = toDelete;
    setToDelete(null);
    if (!audio) return;
    setBusy(true);
    setError(null);
    try {
      await deleteLessonAudio(audio.id);
      await load(page);
    } catch (e) {
      setError(apiMessage(e, t("lessonAudio.deleteError")));
    } finally {
      setBusy(false);
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("lessonAudio.title")}</DialogTitle>
            <DialogDescription>
              {t("lessonAudio.description")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={uploadInput}
              type="file"
              accept={LESSON_AUDIO_ACCEPT}
              className="hidden"
              onChange={(e) => void onUpload(e.target.files?.[0])}
            />
            <input
              ref={replaceInput}
              type="file"
              accept={LESSON_AUDIO_ACCEPT}
              className="hidden"
              onChange={(e) => void onReplace(e.target.files?.[0])}
            />
            <Button
              disabled={busy}
              onClick={() => uploadInput.current?.click()}
            >
              <Upload className="mr-2 h-4 w-4" />
              {busy ? t("lessonAudio.uploading") : t("lessonAudio.upload")}
            </Button>
            <p className="text-xs text-muted-foreground">
              {t("lessonAudio.formatsHint")}
            </p>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}

          {loading && !data ? (
            <p className="animate-pulse text-sm text-muted-foreground">
              {t("common.loading")}
            </p>
          ) : loadError ? (
            <p className="text-sm text-destructive">
              {t("lessonAudio.loadError")}
            </p>
          ) : data && data.items.length === 0 ? (
            <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              {t("lessonAudio.empty")}
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {data?.items.map((audio) => (
                <li
                  key={audio.id}
                  className="flex flex-wrap items-center gap-2 p-2 sm:flex-nowrap"
                >
                  <AudioClipPlayButton
                    audioId={audio.id}
                    version={audio.version}
                    name={audio.name}
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    {renaming?.id === audio.id ? (
                      <div className="flex items-center gap-1">
                        <Input
                          autoFocus
                          value={renaming.name}
                          maxLength={NAME_MAX_LENGTH}
                          aria-label={t("lessonAudio.nameLabel")}
                          onChange={(e) =>
                            setRenaming({ id: audio.id, name: e.target.value })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void saveName();
                            if (e.key === "Escape") setRenaming(null);
                          }}
                          className="h-8"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("lessonAudio.saveName")}
                          disabled={busy}
                          onClick={() => void saveName()}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("pageBlocks.cancel")}
                          onClick={() => setRenaming(null)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <p className="truncate font-medium" title={audio.name}>
                        {audio.name}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {formatDuration(audio.durationMs)} ·{" "}
                      {formatBytes(audio.byteSize)} ·{" "}
                      {audio.usageCount > 0
                        ? t("lessonAudio.uses", { count: audio.usageCount })
                        : t("lessonAudio.unused")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        onSelect(audio);
                        onOpenChange(false);
                      }}
                    >
                      {t("lessonAudio.select")}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("lessonAudio.rename")}
                      title={t("lessonAudio.rename")}
                      disabled={busy}
                      onClick={() =>
                        setRenaming({ id: audio.id, name: audio.name })
                      }
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("lessonAudio.replace")}
                      title={t("lessonAudio.replace")}
                      disabled={busy}
                      onClick={() => {
                        replaceTarget.current = audio;
                        replaceInput.current?.click();
                      }}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("lessonAudio.delete")}
                      title={t("lessonAudio.delete")}
                      disabled={busy}
                      onClick={() => setToDelete(audio)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {data && pages > 1 && (
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => void load(page - 1)}
              >
                {t("lessonImages.previous")}
              </Button>
              <span className="text-sm text-muted-foreground">
                {t("lessonImages.pageOf", { page, pages })}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pages || loading}
                onClick={() => void load(page + 1)}
              >
                {t("lessonImages.next")}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("lessonAudio.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("lessonAudio.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("pageBlocks.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              {t("lessonAudio.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
