import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshCw, Trash2, Upload } from "lucide-react";
import type { ApiError } from "@/lib/lessons";
import {
  LESSON_IMAGE_ACCEPT,
  deleteLessonImage,
  formatBytes,
  lessonImageFileProblem,
  lessonImageUrl,
  listLessonImages,
  replaceLessonImageFile,
  uploadLessonImage,
  type LessonImage,
  type LessonImagePage,
} from "@/lib/lessonImages";
import { Button } from "@/components/ui/button";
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

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the chosen image — an existing one, or a freshly uploaded one. */
  onSelect: (image: LessonImage) => void;
}

/** The image library: pick, upload, replace the file of, or delete library images. */
export function ImageLibraryDialog({ open, onOpenChange, onSelect }: Props) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LessonImagePage | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<LessonImage | null>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<LessonImage | null>(null);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const result = await listLessonImages(p);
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
      void load(1);
    }
  }, [open, load]);

  const problemMessage = (file: File): string | null => {
    const problem = lessonImageFileProblem(file);
    return problem ? t(`lessonImages.${problem}`) : null;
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
      const image = await uploadLessonImage(file);
      onSelect(image);
      onOpenChange(false);
    } catch (e) {
      setError(apiMessage(e, t("lessonImages.uploadError")));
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
      await replaceLessonImageFile(target.id, file);
      await load(page);
    } catch (e) {
      setError(apiMessage(e, t("lessonImages.replaceError")));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    const image = toDelete;
    setToDelete(null);
    if (!image) return;
    setBusy(true);
    setError(null);
    try {
      await deleteLessonImage(image.id);
      await load(page);
    } catch (e) {
      setError(apiMessage(e, t("lessonImages.deleteError")));
    } finally {
      setBusy(false);
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("lessonImages.title")}</DialogTitle>
            <DialogDescription>
              {t("lessonImages.description")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-3">
            <input
              ref={uploadInput}
              type="file"
              accept={LESSON_IMAGE_ACCEPT}
              className="hidden"
              onChange={(e) => void onUpload(e.target.files?.[0])}
            />
            <input
              ref={replaceInput}
              type="file"
              accept={LESSON_IMAGE_ACCEPT}
              className="hidden"
              onChange={(e) => void onReplace(e.target.files?.[0])}
            />
            <Button
              disabled={busy}
              onClick={() => uploadInput.current?.click()}
            >
              <Upload className="mr-2 h-4 w-4" />
              {busy ? t("lessonImages.uploading") : t("lessonImages.upload")}
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}

          {loading && !data ? (
            <p className="animate-pulse text-sm text-muted-foreground">
              {t("common.loading")}
            </p>
          ) : loadError ? (
            <p className="text-sm text-destructive">
              {t("lessonImages.loadError")}
            </p>
          ) : data && data.items.length === 0 ? (
            <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              {t("lessonImages.empty")}
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {data?.items.map((image) => (
                <li
                  key={image.id}
                  className="flex flex-col gap-2 rounded-lg border bg-card p-2"
                >
                  <div className="flex h-28 items-center justify-center overflow-hidden rounded bg-muted">
                    <img
                      src={lessonImageUrl(image.id, image.version)}
                      alt={t("lessonImages.imageAlt", { name: image.fileName })}
                      loading="lazy"
                      decoding="async"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 text-xs">
                    <p className="truncate font-medium" title={image.fileName}>
                      {image.fileName}
                    </p>
                    <p className="text-muted-foreground">
                      {formatBytes(image.byteSize)} ·{" "}
                      {image.usageCount > 0
                        ? t("lessonImages.uses", { count: image.usageCount })
                        : t("lessonImages.unused")}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center gap-1">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={busy}
                      onClick={() => {
                        onSelect(image);
                        onOpenChange(false);
                      }}
                    >
                      {t("lessonImages.select")}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("lessonImages.replace")}
                      title={t("lessonImages.replace")}
                      disabled={busy}
                      onClick={() => {
                        replaceTarget.current = image;
                        replaceInput.current?.click();
                      }}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("lessonImages.delete")}
                      title={t("lessonImages.delete")}
                      disabled={busy}
                      onClick={() => setToDelete(image)}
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
            <AlertDialogTitle>{t("lessonImages.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("lessonImages.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("pageBlocks.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              {t("lessonImages.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
