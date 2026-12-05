import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CornerRightDown,
  CornerRightUp,
  ImagePlus,
  MousePointerClick,
  TextCursorInput,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { ApiError } from "@/lib/lessons";
import {
  PAGE_BLOCK_MAX,
  createButtonBlock,
  createTextInputBlock,
  createImageBlock,
  createTextBlock,
  deleteBlock,
  groupIntoRows,
  listPageBlocks,
  saveLayout,
  updateBlock,
  updateButtonBlock,
  updateTextInputBlock,
  updateImageBlock,
  type ButtonBlockContent,
  type TextInputBlockContent,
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
import {
  MAX_PER_ROW,
  joinNextRow,
  joinPreviousRow,
  moveBeside,
  moveDown,
  moveLeft,
  moveRight,
  moveToNewRow,
  moveUp,
  type Layout,
} from "@/lib/pageLayout";
import { BlockView } from "@/components/lessons/BlockRenderer";
import { ROW_GRID_CLASSES } from "@/components/lessons/rowGrid";
import {
  BesideDropZone,
  DragHandle,
  RowDropZone,
  type DropTarget,
} from "./BlockDropZone";
import { ButtonBlockEditor } from "./ButtonBlockEditor";
import { TextInputBlockEditor } from "./TextInputBlockEditor";
import { ImageBlockEditor } from "./ImageBlockEditor";
import { ImageLibraryDialog } from "./ImageLibraryDialog";
import { TextBlockEditor } from "./TextBlockEditor";

const NEW = "new";

interface Props {
  pageId: string;
  /** Reports whether the block being edited has unsaved changes. Must be a stable callback. */
  onDirtyChange: (dirty: boolean) => void;
}

function MoveButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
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
  /** Id of the block being dragged, null when no drag is in progress. */
  const [dragId, setDragId] = useState<string | null>(null);
  /** True while an arrangement save is in flight. */
  const [layoutSaving, setLayoutSaving] = useState(false);
  const sensors = useSensors(
    // A few pixels of travel before a drag starts, so a stray click never moves anything.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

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

  /** Appends an empty text input block; it stays movable at once, Edit sets its label. */
  const addTextInput = async () => {
    setActionError(null);
    try {
      await createTextInputBlock(pageId);
      await load();
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.actionError")));
      await load();
    }
  };

  const saveTextInput = async (value: TextInputBlockContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateTextInputBlock(editing, value);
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

  const rows = useMemo(() => groupIntoRows(blocks), [blocks]);
  const layout: Layout = useMemo(
    () => rows.map((row) => row.map((b) => b.id)),
    [rows],
  );

  /**
   * Applies a new arrangement at once and saves it. If the save fails the list is reloaded from
   * the server (the previous arrangement comes back) and an error is shown. The leave-page guard
   * is raised while the request is in flight.
   */
  const applyLayout = async (next: Layout | null) => {
    if (!next || layoutSaving) return;
    const byId = new Map(blocks.map((b) => [b.id, b]));
    const optimistic = next.flatMap((row, r) =>
      row.map((id) => ({ ...byId.get(id)!, row: r + 1 })),
    );
    setActionError(null);
    setBlocks(optimistic);
    setLayoutSaving(true);
    onDirtyChange(true);
    try {
      setBlocks(await saveLayout(pageId, next));
    } catch {
      setActionError(t("pageBlocks.layoutError"));
      await load();
    } finally {
      setLayoutSaving(false);
      onDirtyChange(false);
    }
  };

  const handleDragStart = (e: DragStartEvent) => setDragId(String(e.active.id));

  const handleDragEnd = (e: DragEndEvent) => {
    setDragId(null);
    const target = e.over?.data.current as DropTarget | undefined;
    const id = String(e.active.id);
    if (!target) return;
    void applyLayout(
      target.kind === "row"
        ? moveToNewRow(layout, id, target.index)
        : moveBeside(layout, id, target.targetId, target.side),
    );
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
        <Button
          variant="outline"
          onClick={() => void addTextInput()}
          disabled={busy || atLimit}
        >
          <TextCursorInput className="mr-2 h-4 w-4" />
          {t("pageBlocks.addTextInput")}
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

      <DndContext
        id="page-blocks-dnd"
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDragId(null)}
      >
        <div className="space-y-4">
          {rows.map((row, r) => {
            const rowFull =
              dragId !== null &&
              row.length >= MAX_PER_ROW &&
              !row.some((b) => b.id === dragId);
            return (
              <div key={row[0].id} className="space-y-4">
                {dragId && <RowDropZone index={r} />}
                <div className={ROW_GRID_CLASSES[row.length] ?? ""}>
                  {row.map((block) => (
                    <div
                      key={block.id}
                      className={`relative min-w-0 rounded-lg border bg-card p-4 ${
                        dragId === block.id ? "opacity-40" : ""
                      }`}
                    >
                      {dragId && dragId !== block.id && (
                        <>
                          {moveBeside(layout, dragId, block.id, "left") && (
                            <BesideDropZone targetId={block.id} side="left" />
                          )}
                          {moveBeside(layout, dragId, block.id, "right") && (
                            <BesideDropZone targetId={block.id} side="right" />
                          )}
                        </>
                      )}
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {editing !== block.id && (
                            <DragHandle
                              id={block.id}
                              disabled={busy || layoutSaving}
                            />
                          )}
                          {t("pageBlocks.block", { n: block.position })}
                        </span>
                        {editing !== block.id && (
                          <div className="flex min-w-0 flex-wrap justify-end gap-1">
                            {moveUp(layout, block.id) && (
                              <MoveButton
                                label={t("pageBlocks.moveUp")}
                                disabled={busy || layoutSaving}
                                onClick={() =>
                                  applyLayout(moveUp(layout, block.id))
                                }
                              >
                                <ArrowUp className="h-4 w-4" />
                              </MoveButton>
                            )}
                            {moveDown(layout, block.id) && (
                              <MoveButton
                                label={t("pageBlocks.moveDown")}
                                disabled={busy || layoutSaving}
                                onClick={() =>
                                  applyLayout(moveDown(layout, block.id))
                                }
                              >
                                <ArrowDown className="h-4 w-4" />
                              </MoveButton>
                            )}
                            {moveLeft(layout, block.id) && (
                              <MoveButton
                                label={t("pageBlocks.moveLeft")}
                                disabled={busy || layoutSaving}
                                onClick={() =>
                                  applyLayout(moveLeft(layout, block.id))
                                }
                              >
                                <ArrowLeft className="h-4 w-4" />
                              </MoveButton>
                            )}
                            {moveRight(layout, block.id) && (
                              <MoveButton
                                label={t("pageBlocks.moveRight")}
                                disabled={busy || layoutSaving}
                                onClick={() =>
                                  applyLayout(moveRight(layout, block.id))
                                }
                              >
                                <ArrowRight className="h-4 w-4" />
                              </MoveButton>
                            )}
                            {joinPreviousRow(layout, block.id) && (
                              <MoveButton
                                label={t("pageBlocks.joinPrevious")}
                                disabled={busy || layoutSaving}
                                onClick={() =>
                                  applyLayout(joinPreviousRow(layout, block.id))
                                }
                              >
                                <CornerRightUp className="h-4 w-4" />
                              </MoveButton>
                            )}
                            {joinNextRow(layout, block.id) && (
                              <MoveButton
                                label={t("pageBlocks.joinNext")}
                                disabled={busy || layoutSaving}
                                onClick={() =>
                                  applyLayout(joinNextRow(layout, block.id))
                                }
                              >
                                <CornerRightDown className="h-4 w-4" />
                              </MoveButton>
                            )}
                            <MoveButton
                              label={t("pageBlocks.edit")}
                              disabled={busy || layoutSaving}
                              onClick={() => startEditing(block.id)}
                            >
                              <Pencil className="h-4 w-4" />
                            </MoveButton>
                            <MoveButton
                              label={t("pageBlocks.delete")}
                              disabled={busy || layoutSaving}
                              onClick={() => setToDelete(block)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </MoveButton>
                          </div>
                        )}
                      </div>
                      {block.type === "TEXT_INPUT" && editing === block.id ? (
                        <TextInputBlockEditor
                          initial={block.content}
                          saving={saving}
                          error={saveError}
                          onSave={saveTextInput}
                          onCancel={cancelEditing}
                          onDirtyChange={handleDirty}
                        />
                      ) : block.type === "BUTTON" && editing === block.id ? (
                        <ButtonBlockEditor
                          initial={block.content}
                          saving={saving}
                          error={saveError}
                          onSave={saveButton}
                          onCancel={cancelEditing}
                          onDirtyChange={handleDirty}
                        />
                      ) : block.type === "IMAGE" && editing === block.id ? (
                        <ImageBlockEditor
                          initial={block.content}
                          saving={saving}
                          error={saveError}
                          onSave={saveImage}
                          onCancel={cancelEditing}
                          onDirtyChange={handleDirty}
                        />
                      ) : block.type === "TEXT" && editing === block.id ? (
                        <TextBlockEditor
                          initial={block.content}
                          saving={saving}
                          error={saveError}
                          onSave={save}
                          onCancel={cancelEditing}
                          onDirtyChange={handleDirty}
                        />
                      ) : (
                        <BlockView block={block} />
                      )}
                    </div>
                  ))}
                </div>
                {rowFull && (
                  <p className="text-center text-xs text-muted-foreground">
                    {t("pageBlocks.rowFull", { max: MAX_PER_ROW })}
                  </p>
                )}
              </div>
            );
          })}
          {dragId && <RowDropZone index={rows.length} />}
          {editing === NEW && (
            <div className="rounded-lg border bg-card p-4">
              <TextBlockEditor
                initial={null}
                saving={saving}
                error={saveError}
                onSave={save}
                onCancel={cancelEditing}
                onDirtyChange={handleDirty}
              />
            </div>
          )}
        </div>
        <DragOverlay>
          {dragId ? (
            <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-lg">
              {t("pageBlocks.block", {
                n: blocks.find((b) => b.id === dragId)?.position ?? 0,
              })}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      {layoutSaving && (
        <p className="text-xs text-muted-foreground" role="status">
          {t("pageBlocks.layoutSaving")}
        </p>
      )}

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
