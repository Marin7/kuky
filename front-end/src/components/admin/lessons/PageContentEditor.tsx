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
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpFromLine,
  ArrowUpToLine,
  CornerRightDown,
  CornerRightUp,
  Group,
  ImagePlus,
  MousePointerClick,
  TextCursorInput,
  Pencil,
  Plus,
  Trash2,
  Ungroup,
} from "lucide-react";
import type { ApiError } from "@/lib/lessons";
import {
  PAGE_BLOCK_MAX,
  createButtonBlock,
  createGroupBlock,
  createTextInputBlock,
  createImageBlock,
  createTextBlock,
  deleteBlock,
  groupIntoRows,
  listPageBlocks,
  saveLayout,
  ungroupBlock,
  updateBlock,
  updateButtonBlock,
  updateTextInputBlock,
  updateImageBlock,
  type ButtonBlockContent,
  type TextInputBlockContent,
  type AdminGroupBlock,
  type AdminLeafBlock,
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
  GROUP_MAX_CHILDREN,
  GROUP_MAX_PER_ROW,
  MAX_PER_ROW,
  childCount,
  groupOf,
  moveBesideInGroup,
  joinNextRow,
  joinPreviousRow,
  moveBesideAny,
  moveDown,
  moveIntoGroup,
  moveLeft,
  moveOutOfGroup,
  moveRight,
  moveToAdjacentGroup,
  moveToNewRowAny,
  moveUp,
  withGroupRows,
  withRows,
  type Arrangement,
  type Layout,
} from "@/lib/pageLayout";
import { BlockView } from "@/components/lessons/BlockRenderer";
import { ROW_GRID_CLASSES } from "@/components/lessons/rowGrid";
import {
  BesideDropZone,
  DragHandle,
  GroupDropZone,
  RowDropZone,
  type DropTarget,
} from "./BlockDropZone";
import { ButtonBlockEditor } from "./ButtonBlockEditor";
import { GroupBlockCard } from "./GroupBlockCard";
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
  /** Group the NEW text block is created in (null = top level). */
  const [newParent, setNewParent] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminPageBlock | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  /** Group the image picked from the library goes into (null = top level). */
  const [libraryParent, setLibraryParent] = useState<string | null>(null);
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

  /** Every block of the page counts toward the limit: groups and their children. */
  const totalBlocks = blocks.reduce(
    (n, b) => n + 1 + (b.type === "GROUP" ? b.children.length : 0),
    0,
  );
  const atLimit = totalBlocks >= PAGE_BLOCK_MAX;

  const errorMessage = (e: unknown, fallback: string): string => {
    const err = e as ApiError | undefined;
    if (err?.error === "LESSON_PAGE_BLOCK_LIMIT_REACHED") {
      return t("pageBlocks.limit", { max: PAGE_BLOCK_MAX });
    }
    if (err?.error === "GROUP_FULL") {
      return t("pageBlocks.groupFull", { max: GROUP_MAX_CHILDREN });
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

  const startNewText = (parent: string | null) => {
    setNewParent(parent);
    startEditing(NEW);
  };

  const stopEditing = () => {
    setEditing(null);
    setNewParent(null);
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
      if (editing === NEW) {
        await createTextBlock(pageId, doc, newParent ?? undefined);
      } else {
        await updateBlock(editing, doc);
      }
      await load();
      stopEditing();
    } catch (e) {
      setSaveError(errorMessage(e, t("pageBlocks.saveError")));
      if (
        (e as ApiError | undefined)?.error ===
          "LESSON_PAGE_BLOCK_LIMIT_REACHED" ||
        (e as ApiError | undefined)?.error === "GROUP_FULL"
      ) {
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  /** Runs a create call, reloads, and (optionally) opens the new block for editing. */
  const addBlock = async (
    create: () => Promise<{ id: string }>,
    openForEditing: boolean,
  ) => {
    setActionError(null);
    try {
      const block = await create();
      await load();
      if (openForEditing) startEditing(block.id);
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.actionError")));
      await load();
    }
  };

  /** Appends an image block for a library image and opens it for alt text and caption. */
  const addImage = (image: LessonImage) =>
    addBlock(
      () =>
        createImageBlock(pageId, image.id, "", "", libraryParent ?? undefined),
      true,
    );

  const openLibrary = (parent: string | null) => {
    setLibraryParent(parent);
    setLibraryOpen(true);
  };

  /** Appends a default button block and opens it for editing. */
  const addButton = (parent: string | null) =>
    addBlock(
      () => createButtonBlock(pageId, undefined, parent ?? undefined),
      true,
    );

  /** Appends an empty text input block; it stays movable at once, Edit sets its label. */
  const addTextInput = (parent: string | null) =>
    addBlock(
      () => createTextInputBlock(pageId, undefined, parent ?? undefined),
      false,
    );

  const addGroup = () => addBlock(() => createGroupBlock(pageId), false);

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
  const arrangement: Arrangement = useMemo(() => {
    const groups: Record<string, Layout> = {};
    for (const b of blocks) {
      if (b.type === "GROUP") {
        groups[b.id] = groupIntoRows(b.children).map((row) =>
          row.map((c) => c.id),
        );
      }
    }
    return { rows: rows.map((row) => row.map((b) => b.id)), groups };
  }, [blocks, rows]);
  const layout: Layout = arrangement.rows;

  /** Finds any block of the page, children included. */
  const findBlock = (id: string): AdminPageBlock | undefined => {
    for (const b of blocks) {
      if (b.id === id) return b;
      if (b.type === "GROUP") {
        const child = b.children.find((c) => c.id === id);
        if (child) return child;
      }
    }
    return undefined;
  };

  /**
   * Applies a new arrangement at once and saves it. If the save fails the list is reloaded from
   * the server (the previous arrangement comes back) and an error is shown. The leave-page guard
   * is raised while the request is in flight.
   */
  const applyArrangement = async (next: Arrangement | null) => {
    if (!next || layoutSaving) return;
    const optimistic = next.rows.flatMap((row, r) =>
      row.map((id): AdminPageBlock => {
        const b = findBlock(id)!;
        if (b.type !== "GROUP") return { ...b, row: r + 1 };
        const children = (next.groups[id] ?? []).flatMap((childRow, cr) =>
          childRow.map((cid) => ({
            ...(findBlock(cid) as AdminLeafBlock),
            row: cr + 1,
          })),
        );
        return { ...b, row: r + 1, children };
      }),
    );
    setActionError(null);
    setBlocks(optimistic);
    setLayoutSaving(true);
    onDirtyChange(true);
    try {
      setBlocks(await saveLayout(pageId, next.rows, next.groups));
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.layoutError")));
      await load();
    } finally {
      setLayoutSaving(false);
      onDirtyChange(false);
    }
  };

  /** Removes a group but keeps its elements as top-level rows. */
  const doUngroup = async (group: AdminGroupBlock) => {
    if (layoutSaving) return;
    setActionError(null);
    setLayoutSaving(true);
    onDirtyChange(true);
    try {
      setBlocks(await ungroupBlock(group.id));
    } catch (e) {
      setActionError(errorMessage(e, t("pageBlocks.actionError")));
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
    void applyArrangement(
      target.kind === "row"
        ? moveToNewRowAny(arrangement, id, target.index)
        : target.kind === "beside"
          ? groupOf(arrangement, target.targetId)
            ? moveBesideInGroup(arrangement, id, target.targetId, target.side)
            : moveBesideAny(arrangement, id, target.targetId, target.side)
          : moveIntoGroup(arrangement, id, target.groupId, target.index),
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
  const locked = busy || layoutSaving;

  /** The editor of a leaf block being edited, or its normal view. */
  const renderLeafBody = (block: AdminLeafBlock) => {
    if (editing !== block.id) return <BlockView block={block} />;
    const common = {
      saving,
      error: saveError,
      onCancel: cancelEditing,
      onDirtyChange: handleDirty,
    };
    if (block.type === "TEXT_INPUT") {
      return (
        <TextInputBlockEditor
          initial={block.content}
          onSave={saveTextInput}
          {...common}
        />
      );
    }
    if (block.type === "BUTTON") {
      return (
        <ButtonBlockEditor
          initial={block.content}
          onSave={saveButton}
          {...common}
        />
      );
    }
    if (block.type === "IMAGE") {
      return (
        <ImageBlockEditor
          initial={block.content}
          onSave={saveImage}
          {...common}
        />
      );
    }
    return (
      <TextBlockEditor initial={block.content} onSave={save} {...common} />
    );
  };

  /** Buttons that move a block, depending on whether it is top-level or inside a group. */
  const renderMoves = (block: AdminPageBlock, inGroup: boolean) => {
    const groupId = inGroup ? groupOf(arrangement, block.id) : null;
    // The row functions work on the block's own scope: the page rows, or its group's rows.
    const scopeRows: Layout =
      groupId !== null ? arrangement.groups[groupId] : layout;
    const max = groupId !== null ? GROUP_MAX_PER_ROW : MAX_PER_ROW;
    const lift = (next: Layout | null) =>
      groupId !== null
        ? withGroupRows(arrangement, groupId, next)
        : withRows(arrangement, next);
    const items: {
      key: string;
      label: string;
      icon: React.ReactNode;
      next: Arrangement | null;
    }[] = [
      {
        key: "up",
        label: t("pageBlocks.moveUp"),
        icon: <ArrowUp className="h-4 w-4" />,
        next: lift(moveUp(scopeRows, block.id)),
      },
      {
        key: "down",
        label: t("pageBlocks.moveDown"),
        icon: <ArrowDown className="h-4 w-4" />,
        next: lift(moveDown(scopeRows, block.id)),
      },
      {
        key: "left",
        label: t("pageBlocks.moveLeft"),
        icon: <ArrowLeft className="h-4 w-4" />,
        next: lift(moveLeft(scopeRows, block.id)),
      },
      {
        key: "right",
        label: t("pageBlocks.moveRight"),
        icon: <ArrowRight className="h-4 w-4" />,
        next: lift(moveRight(scopeRows, block.id)),
      },
      {
        key: "joinPrev",
        label: t("pageBlocks.joinPrevious"),
        icon: <CornerRightUp className="h-4 w-4" />,
        next: lift(joinPreviousRow(scopeRows, block.id, max)),
      },
      {
        key: "joinNext",
        label: t("pageBlocks.joinNext"),
        icon: <CornerRightDown className="h-4 w-4" />,
        next: lift(joinNextRow(scopeRows, block.id, max)),
      },
      ...(block.type === "GROUP"
        ? []
        : [
            {
              key: "prevGroup",
              label: t("pageBlocks.moveToPreviousGroup"),
              icon: <ArrowUpToLine className="h-4 w-4" />,
              next: moveToAdjacentGroup(arrangement, block.id, -1),
            },
            {
              key: "nextGroup",
              label: t("pageBlocks.moveToNextGroup"),
              icon: <ArrowDownToLine className="h-4 w-4" />,
              next: moveToAdjacentGroup(arrangement, block.id, 1),
            },
          ]),
      ...(inGroup
        ? [
            {
              key: "out",
              label: t("pageBlocks.moveOutOfGroup"),
              icon: <ArrowUpFromLine className="h-4 w-4" />,
              next: moveOutOfGroup(arrangement, block.id),
            },
          ]
        : []),
    ];
    return items
      .filter((item) => item.next)
      .map((item) => (
        <MoveButton
          key={item.key}
          label={item.label}
          disabled={locked}
          onClick={() => void applyArrangement(item.next)}
        >
          {item.icon}
        </MoveButton>
      ));
  };

  /** Edit / delete (and, for a group, ungroup) buttons. */
  const renderActions = (block: AdminPageBlock) => (
    <>
      {block.type === "GROUP" ? (
        block.children.length > 0 && (
          <MoveButton
            label={t("pageBlocks.ungroup")}
            disabled={locked}
            onClick={() => void doUngroup(block)}
          >
            <Ungroup className="h-4 w-4" />
          </MoveButton>
        )
      ) : (
        <MoveButton
          label={t("pageBlocks.edit")}
          disabled={locked}
          onClick={() => startEditing(block.id)}
        >
          <Pencil className="h-4 w-4" />
        </MoveButton>
      )}
      <MoveButton
        label={
          block.type === "GROUP"
            ? t("pageBlocks.deleteGroup")
            : t("pageBlocks.delete")
        }
        disabled={locked}
        onClick={() => setToDelete(block)}
      >
        <Trash2 className="h-4 w-4" />
      </MoveButton>
    </>
  );

  /** A child of a group: compact card with its own toolbar. */
  const renderChild = (child: AdminLeafBlock) => (
    <div
      key={child.id}
      className={`relative min-w-0 rounded-md border bg-card p-3 ${
        dragId === child.id ? "opacity-40" : ""
      }`}
    >
      {dragId && dragId !== child.id && (
        <>
          {moveBesideInGroup(arrangement, dragId, child.id, "left") && (
            <BesideDropZone targetId={child.id} side="left" />
          )}
          {moveBesideInGroup(arrangement, dragId, child.id, "right") && (
            <BesideDropZone targetId={child.id} side="right" />
          )}
        </>
      )}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {editing !== child.id && (
            <DragHandle id={child.id} disabled={locked} />
          )}
          {t("pageBlocks.block", { n: child.position })}
        </span>
        {editing !== child.id && (
          <div className="flex min-w-0 flex-wrap justify-end gap-1">
            {renderMoves(child, true)}
            {renderActions(child)}
          </div>
        )}
      </div>
      {renderLeafBody(child)}
    </div>
  );

  const renderGroup = (group: AdminGroupBlock) => {
    const full = group.children.length >= GROUP_MAX_CHILDREN;
    const childRows = groupIntoRows(group.children);
    // A drag can drop between the group's rows only if the group can take that block.
    const canDrop =
      dragId !== null && moveIntoGroup(arrangement, dragId, group.id) !== null;
    const addDisabled = locked || full || atLimit;
    return (
      <GroupBlockCard
        childCount={group.children.length}
        newEditor={
          editing === NEW && newParent === group.id ? (
            <div className="rounded-md border bg-card p-3">
              <TextBlockEditor
                initial={null}
                saving={saving}
                error={saveError}
                onSave={save}
                onCancel={cancelEditing}
                onDirtyChange={handleDirty}
              />
            </div>
          ) : undefined
        }
        addBar={
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-xs text-muted-foreground">
                {t("pageBlocks.addToGroup")}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={addDisabled}
                onClick={() => startNewText(group.id)}
              >
                <Plus className="mr-1 h-3 w-3" />
                {t("pageBlocks.addText")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={addDisabled}
                onClick={() => openLibrary(group.id)}
              >
                <ImagePlus className="mr-1 h-3 w-3" />
                {t("pageBlocks.addImage")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={addDisabled}
                onClick={() => void addButton(group.id)}
              >
                <MousePointerClick className="mr-1 h-3 w-3" />
                {t("pageBlocks.addButton")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={addDisabled}
                onClick={() => void addTextInput(group.id)}
              >
                <TextCursorInput className="mr-1 h-3 w-3" />
                {t("pageBlocks.addTextInput")}
              </Button>
            </div>
            {full && (
              <p className="text-xs text-muted-foreground">
                {t("pageBlocks.groupFull", { max: GROUP_MAX_CHILDREN })}
              </p>
            )}
          </div>
        }
      >
        {childRows.map((row, r) => (
          <div key={row[0].id} className="space-y-4">
            {canDrop && <GroupDropZone groupId={group.id} index={r} />}
            <div className={ROW_GRID_CLASSES[row.length] ?? ""}>
              {row.map(renderChild)}
            </div>
          </div>
        ))}
        {canDrop && (
          <GroupDropZone groupId={group.id} index={childRows.length} />
        )}
      </GroupBlockCard>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("pageBlocks.count", { count: totalBlocks, max: PAGE_BLOCK_MAX })}
        </p>
        <Button onClick={() => startNewText(null)} disabled={busy || atLimit}>
          <Plus className="mr-2 h-4 w-4" />
          {t("pageBlocks.addText")}
        </Button>
        <Button
          variant="outline"
          onClick={() => openLibrary(null)}
          disabled={busy || atLimit}
        >
          <ImagePlus className="mr-2 h-4 w-4" />
          {t("pageBlocks.addImage")}
        </Button>
        <Button
          variant="outline"
          onClick={() => void addButton(null)}
          disabled={busy || atLimit}
        >
          <MousePointerClick className="mr-2 h-4 w-4" />
          {t("pageBlocks.addButton")}
        </Button>
        <Button
          variant="outline"
          onClick={() => void addTextInput(null)}
          disabled={busy || atLimit}
        >
          <TextCursorInput className="mr-2 h-4 w-4" />
          {t("pageBlocks.addTextInput")}
        </Button>
        <Button
          variant="outline"
          onClick={() => void addGroup()}
          disabled={busy || atLimit}
        >
          <Group className="mr-2 h-4 w-4" />
          {t("pageBlocks.addGroup")}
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
                          {moveBesideAny(
                            arrangement,
                            dragId,
                            block.id,
                            "left",
                          ) && (
                            <BesideDropZone targetId={block.id} side="left" />
                          )}
                          {moveBesideAny(
                            arrangement,
                            dragId,
                            block.id,
                            "right",
                          ) && (
                            <BesideDropZone targetId={block.id} side="right" />
                          )}
                        </>
                      )}
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {editing !== block.id && (
                            <DragHandle id={block.id} disabled={locked} />
                          )}
                          {t("pageBlocks.block", { n: block.position })}
                        </span>
                        {editing !== block.id && (
                          <div className="flex min-w-0 flex-wrap justify-end gap-1">
                            {renderMoves(block, false)}
                            {renderActions(block)}
                          </div>
                        )}
                      </div>
                      {block.type === "GROUP"
                        ? renderGroup(block)
                        : renderLeafBody(block)}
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
          {editing === NEW && newParent === null && (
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
                n: findBlock(dragId)?.position ?? 0,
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
            <AlertDialogTitle>
              {toDelete?.type === "GROUP"
                ? t("pageBlocks.deleteGroupTitle")
                : t("pageBlocks.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.type === "GROUP"
                ? t("pageBlocks.deleteGroupBody", {
                    count: toDelete.children.length,
                  })
                : t("pageBlocks.deleteBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("pageBlocks.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              {toDelete?.type === "GROUP"
                ? t("pageBlocks.deleteGroup")
                : t("pageBlocks.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
