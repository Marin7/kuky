import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  MousePointerClick,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { ApiError } from "@/lib/lessons";
import {
  PAGE_BLOCK_MAX,
  createButtonBlock,
  createImageBlock,
  createTextBlock,
  deleteBlock,
  listPageBlocks,
  reorderBlocks,
  updateBlock,
  updateButtonBlock,
  updateImageBlock,
  type ButtonBlockContent,
  type AdminPageBlock,
  type RichTextDoc,
} from "@/lib/pageBlocks";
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
import type { LessonImage } from "@/lib/lessonImages";
import { ButtonBlockView } from "@/components/lessons/ButtonBlockView";
import { ImageBlockView } from "@/components/lessons/ImageBlockView";
import { RichTextDocument } from "@/components/lessons/RichTextDocument";
import { ButtonBlockEditor } from "./ButtonBlockEditor";
import { ImageBlockEditor } from "./ImageBlockEditor";
import { ImageLibraryDialog } from "./ImageLibraryDialog";
import { TextBlockEditor } from "./TextBlockEditor";

const NEW = "new";

interface Props {
  pageId: string;
  /** Reports whether the block being edited has unsaved changes. Must be a stable callback. */
  onDirtyChange: (dirty: boolean) => void;
}

export function PageContentEditor({ pageId, onDirtyChange }: Props) {
  const { t } = useTranslation();
  const [blocks, setBlocks] = useState<AdminPageBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  /** Id of the block being edited, NEW for a block being created, null for none. */
  const [editing, setEditing] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminPageBlock | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const handleDirty = useCallback(
    (value: boolean) => {
      setDirty(value);
      onDirtyChange(value);
    },
    [onDirtyChange],
  );

  const load = useCallback(
    () =>
      listPageBlocks(pageId)
        .then((list) => {
          setBlocks(list);
          setLoadError(false);
        })
        .catch(() => setLoadError(true)),
    [pageId],
  );

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const atLimit = blocks.length >= PAGE_BLOCK_MAX;

  const errorMessage = (e: unknown, fallback: string): string => {
    const err = e as ApiError | undefined;
    if (err?.error === "LESSON_PAGE_BLOCK_LIMIT_REACHED") {
      return t("pageBlocks.limit", { max: PAGE_BLOCK_MAX });
    }
    if (
      (err?.error === "VALIDATION_ERROR" ||
        err?.error === "LESSON_IMAGE_NOT_FOUND") &&
      err.message
    ) {
      return err.message;
    }
    return fallback;
  };

  const startEditing = (id: string) => {
    setSaveError(null);
    setActionError(null);
    setEditing(id);
  };

  const stopEditing = () => {
    setEditing(null);
    setSaveError(null);
  };

  const cancelEditing = () => {
    if (dirty && !window.confirm(t("pageBlocks.unsaved"))) return;
    stopEditing();
  };

  const save = async (doc: RichTextDoc) => {
    if (!editing) return;
    setSaving(true);
    setSaveError(null);
    try {
      if (editing === NEW) await createTextBlock(pageId, doc);
      else await updateBlock(editing, doc);
      await load();
      stopEditing();
    } catch (e) {
      setSaveError(errorMessage(e, t("pageBlocks.saveError")));
      if (
        (e as ApiError | undefined)?.error === "LESSON_PAGE_BLOCK_LIMIT_REACHED"
      ) {
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  /** Appends an image block for a library image and opens it for alt text and caption. */
  const addImage = async (image: LessonImage) => {
    setActionError(null);
    try {
      const block = await createImageBlock(pageId, image.id);
      await load();
      startEditing(block.id);
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.actionError")));
      await load();
    }
  };

  /** Appends a default button block and opens it for editing. */
  const addButton = async () => {
    setActionError(null);
    try {
      const block = await createButtonBlock(pageId);
      await load();
      startEditing(block.id);
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.actionError")));
      await load();
    }
  };

  const saveButton = async (value: ButtonBlockContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateButtonBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      setSaveError(errorMessage(e, t("pageBlocks.saveError")));
    } finally {
      setSaving(false);
    }
  };

  const saveImage = async (
    value: { alt: string; caption: string },
    imageId?: string,
  ) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateImageBlock(editing, value, imageId);
      await load();
      stopEditing();
    } catch (e) {
      setSaveError(errorMessage(e, t("pageBlocks.saveError")));
    } finally {
      setSaving(false);
    }
  };

  const move = async (index: number, delta: -1 | 1) => {
    const ids = blocks.map((b) => b.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    setActionError(null);
    try {
      setBlocks(await reorderBlocks(pageId, ids));
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.actionError")));
      await load();
    }
  };

  const confirmDelete = async () => {
    const block = toDelete;
    setToDelete(null);
    if (!block) return;
    setActionError(null);
    try {
      await deleteBlock(block.id);
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.actionError")));
    }
    await load();
  };

  if (loading) {
    return (
      <p className="animate-pulse text-sm text-muted-foreground">
        {t("common.loading")}
      </p>
    );
  }
  if (loadError) {
    return (
      <p className="text-sm text-destructive">{t("pageBlocks.loadError")}</p>
    );
  }

  const busy = editing !== null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("pageBlocks.count", { count: blocks.length, max: PAGE_BLOCK_MAX })}
        </p>
        <Button onClick={() => startEditing(NEW)} disabled={busy || atLimit}>
          <Plus className="mr-2 h-4 w-4" />
          {t("pageBlocks.addText")}
        </Button>
        <Button
          variant="outline"
          onClick={() => setLibraryOpen(true)}
          disabled={busy || atLimit}
        >
          <ImagePlus className="mr-2 h-4 w-4" />
          {t("pageBlocks.addImage")}
        </Button>
        <Button
          variant="outline"
          onClick={() => void addButton()}
          disabled={busy || atLimit}
        >
          <MousePointerClick className="mr-2 h-4 w-4" />
          {t("pageBlocks.addButton")}
        </Button>
      </div>
      {atLimit && (
        <p className="text-sm text-muted-foreground">
          {t("pageBlocks.limit", { max: PAGE_BLOCK_MAX })}
        </p>
      )}
      {actionError && <p className="text-sm text-destructive">{actionError}</p>}

      {blocks.length === 0 && editing !== NEW && (
        <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          {t("pageBlocks.empty")}
        </p>
      )}

      <ol className="space-y-4">
        {blocks.map((block, index) => (
          <li key={block.id} className="rounded-lg border bg-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("pageBlocks.block", { n: block.position })}
              </span>
              {editing !== block.id && (
                <div className="flex shrink-0 gap-1">
                  {blocks.length > 1 && index > 0 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("pageBlocks.moveUp")}
                      title={t("pageBlocks.moveUp")}
                      disabled={busy}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                  )}
                  {blocks.length > 1 && index < blocks.length - 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("pageBlocks.moveDown")}
                      title={t("pageBlocks.moveDown")}
                      disabled={busy}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("pageBlocks.edit")}
                    title={t("pageBlocks.edit")}
                    disabled={busy}
                    onClick={() => startEditing(block.id)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("pageBlocks.delete")}
                    title={t("pageBlocks.delete")}
                    disabled={busy}
                    onClick={() => setToDelete(block)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            {block.type === "BUTTON" ? (
              editing === block.id ? (
                <ButtonBlockEditor
                  initial={block.content}
                  saving={saving}
                  error={saveError}
                  onSave={saveButton}
                  onCancel={cancelEditing}
                  onDirtyChange={handleDirty}
                />
              ) : (
                <ButtonBlockView content={block.content} />
              )
            ) : block.type === "IMAGE" ? (
              editing === block.id ? (
                <ImageBlockEditor
                  initial={block.content}
                  saving={saving}
                  error={saveError}
                  onSave={saveImage}
                  onCancel={cancelEditing}
                  onDirtyChange={handleDirty}
                />
              ) : (
                <ImageBlockView content={block.content} />
              )
            ) : editing === block.id ? (
              <TextBlockEditor
                initial={block.content}
                saving={saving}
                error={saveError}
                onSave={save}
                onCancel={cancelEditing}
                onDirtyChange={handleDirty}
              />
            ) : (
              <RichTextDocument doc={block.content} />
            )}
          </li>
        ))}
        {editing === NEW && (
          <li className="rounded-lg border bg-card p-4">
            <TextBlockEditor
              initial={null}
              saving={saving}
              error={saveError}
              onSave={save}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          </li>
        )}
      </ol>

      <ImageLibraryDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        onSelect={(image) => void addImage(image)}
      />

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("pageBlocks.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("pageBlocks.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("pageBlocks.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              {t("pageBlocks.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
