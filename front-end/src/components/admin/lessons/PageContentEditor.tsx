import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioOf } from "@/lib/lessonAudio";
import { getLessonPage } from "@/lib/lessonPages";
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
  ClipboardPaste,
  CornerRightDown,
  CornerRightUp,
  Group,
  ImagePlus,
  Link2,
  RotateCw,
  ListChecks,
  Brackets,
  ArrowDownUp,
  MessagesSquare,
  Speech,
  ScanSearch,
  Shapes,
  ArrowLeftRight,
  PenLine,
  MousePointerClick,
  TextCursorInput,
  Pencil,
  Plus,
  Trash2,
  Ungroup,
} from "lucide-react";
import type { ApiError } from "@/lib/lessons";
import {
  ACTIVITY_MAX_ANSWERS,
  ACTIVITY_MIN_ANSWERS,
  LINKED_DRAG_DROP_MAX_ITEMS,
  PAGE_BLOCK_MAX,
  createButtonBlock,
  createGroupBlock,
  createActivityBlock,
  createFillAnswerBlock,
  createMultiBlankBlock,
  updateMultiBlankBlock,
  createMatchingBlock,
  updateMatchingBlock,
  createSortBlock,
  updateSortBlock,
  createClassifyBlock,
  createChatBlock,
  updateChatBlock,
  createSceneBlock,
  updateSceneBlock,
  CHAT_MAX_MESSAGES,
  type AdminChatBlock,
  type AdminSceneBlock,
  type ChatContent,
  type SceneContent,
  createFindErrorsBlock,
  updateFindErrorsBlock,
  FIND_ERRORS_MAX_ITEMS,
  type AdminFindErrorsBlock,
  type FindErrorsContent,
  updateClassifyBlock,
  CLASSIFY_MAX_CATEGORIES,
  CLASSIFY_MAX_ITEMS,
  type AdminClassifyBlock,
  type ClassifyContent,
  SORT_MAX_ITEMS,
  type AdminSortBlock,
  type PageBlock as AnyPageBlock,
  type SortContent,
  matchingMissing,
  richTextPlain,
  MATCHING_MAX_ITEMS,
  type AdminMatchingBlock,
  type MatchingContent,
  updateFillAnswerBlock,
  fillAnswerMissing,
  multiBlankMissing,
  createLinkedDragDropBlock,
  updateLinkedDragDropBlock,
  linkedDragDropChecker,
  linkedDragDropMissing,
  type AdminLinkedDragDropBlock,
  type LinkedDragDropContent,
  type AdminFillAnswerBlock,
  type AdminMultiBlankBlock,
  type MultiBlankContent,
  type FillAnswerContent,
  createTextInputBlock,
  createFlipCardBlock,
  updateFlipCardBlock,
  type FlipCardContent,
  createImageBlock,
  createTextBlock,
  deleteBlock,
  groupIntoRows,
  listPageBlocks,
  saveLayout,
  ungroupBlock,
  updateBlock,
  updateButtonBlock,
  updateActivityBlock,
  updateTextInputBlock,
  updateImageBlock,
  type ButtonBlockContent,
  type AdminActivityBlock,
  type ActivityContent,
  type AdminButtonBlock,
  type BlockAudioRef,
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
import {
  GROUP_ROW_GRID_CLASSES,
  ROW_GRID_CLASSES,
} from "@/components/lessons/rowGrid";
import {
  BesideDropZone,
  DragHandle,
  GroupDropZone,
  RowDropZone,
  type DropTarget,
} from "./BlockDropZone";
import { ButtonBlockEditor } from "./ButtonBlockEditor";
import { ActivityImportDialog } from "./ActivityImportDialog";
import { ActivityProvider } from "@/components/lessons/ActivityContext";
import {
  AnswerOptionLabel,
  type ActivityAnswerOption,
} from "./ActivityAnswersPicker";
import { GroupBlockCard } from "./GroupBlockCard";
import { TextInputBlockEditor } from "./TextInputBlockEditor";
import { ActivityBlockCard } from "./ActivityBlockCard";
import { ActivityDetailsEditor } from "./ActivityDetailsEditor";
import { FillAnswerBlockCard } from "./FillAnswerBlockCard";
import { FillAnswerEditor } from "./FillAnswerEditor";
import { FillAnswerPreview } from "./FillAnswerPreview";
import { MultiBlankBlockCard } from "./MultiBlankBlockCard";
import { MultiBlankEditor } from "./MultiBlankEditor";
import { MultiBlankPreview } from "./MultiBlankPreview";
import { MatchingBlockCard } from "./MatchingBlockCard";
import { MatchingEditor } from "./MatchingEditor";
import { MatchingPreview } from "./MatchingPreview";
import { SortBlockCard } from "./SortBlockCard";
import { SortEditor } from "./SortEditor";
import { SortPreview } from "./SortPreview";
import { sortMissing } from "@/lib/sortActivity";
import { ClassifyBlockCard } from "./ClassifyBlockCard";
import { ClassifyEditor } from "./ClassifyEditor";
import { ClassifyPreview } from "./ClassifyPreview";
import { ChatBlockCard } from "./ChatBlockCard";
import { ChatEditor } from "./ChatEditor";
import { ChatPreview } from "./ChatPreview";
import { SceneEditor } from "./SceneEditor";
import { FindErrorsBlockCard } from "./FindErrorsBlockCard";
import { FindErrorsEditor } from "./FindErrorsEditor";
import { FindErrorsPreview } from "./FindErrorsPreview";
import {
  existingFindErrorsItems,
  findErrorsProblems,
} from "@/lib/findErrorsActivity";
import {
  classifyCategoryName,
  classifyProblems,
  existingCategories,
  flattenBlocks,
  itemOrder,
} from "@/lib/classifyActivity";
import type { MatchingItemBlock } from "@/components/lessons/MatchingItem";
import { LinkedDragDropBlockCard } from "./LinkedDragDropBlockCard";
import { LinkedDragDropEditor } from "./LinkedDragDropEditor";
import { LinkedDragDropPreview } from "./LinkedDragDropPreview";
import type { LinkableBlock } from "./LinkedBlocksPicker";
import { ActivityBlockView } from "@/components/lessons/ActivityBlockView";
import { activityChecker } from "@/lib/pageBlocks";
import { ImageBlockEditor } from "./ImageBlockEditor";
import { ImageLibraryDialog } from "./ImageLibraryDialog";
import { TextBlockEditor } from "./TextBlockEditor";
import { FlipCardBlockEditor } from "./FlipCardBlockEditor";
import { FlipCardBlockCard } from "./FlipCardBlockCard";
import { PageAudioProvider } from "@/components/lessons/PageAudioContext";

const NEW = "new";

interface Props {
  pageId: string;
  /** Reports whether the block being edited has unsaved changes. Must be a stable callback. */
  onDirtyChange: (dirty: boolean) => void;
  /**
   * Called after the block list is reloaded or an arrangement is saved — i.e. after every draft
   * change (spec 079), and harmlessly after a failed one too — so the page can refresh its status.
   */
  onContentSaved?: () => void;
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

export function PageContentEditor({
  pageId,
  onDirtyChange,
  onContentSaved,
}: Props) {
  const { t } = useTranslation();
  const [blocks, setBlocks] = useState<AdminPageBlock[]>([]);
  // Theory lessons are reading-only: no activities, buttons or text boxes (the server enforces it).
  const [isTheory, setIsTheory] = useState(false);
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
  /** True while the "Importar actividad" dialog (spec 090) is open. */
  const [importOpen, setImportOpen] = useState(false);
  const sensors = useSensors(
    // A few pixels of travel before a drag starts, so a stray click never moves anything.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  // Kept in a ref so a new callback identity never re-runs the initial load.
  const contentSaved = useRef(onContentSaved);
  useEffect(() => {
    contentSaved.current = onContentSaved;
  }, [onContentSaved]);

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
          contentSaved.current?.();
        })
        .catch(() => setLoadError(true)),
    [pageId],
  );

  useEffect(() => {
    getLessonPage(pageId)
      .then((p) => setIsTheory(p.lessonKind === "THEORY"))
      .catch(() => setIsTheory(false));
  }, [pageId]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  /** Every block of the page counts toward the limit: groups and their children. */
  const totalBlocks = blocks.reduce(
    (n, b) => n + 1 + (b.type === "GROUP" ? b.children.length : 0),
    0,
  );

  /** Every button of the page (top level and inside groups): the pool linked drag-and-drop items come from. */
  const pageButtons: LinkableBlock[] = blocks.flatMap((b) =>
    (b.type === "GROUP" ? b.children : [b]).flatMap((c) =>
      c.type === "BUTTON"
        ? [{ id: c.id, label: c.content.label, activityId: c.activityId }]
        : [],
    ),
  );
  /**
   * Every button and image of the page (top level and inside groups), in reading order: the pool a
   * choice activity links its answers from (specs 074, 088).
   */
  const pageAnswerOptions: ActivityAnswerOption[] = blocks.flatMap((b) =>
    (b.type === "GROUP" ? b.children : [b]).flatMap(
      (c): ActivityAnswerOption[] =>
        c.type === "BUTTON"
          ? [
              {
                id: c.id,
                kind: "BUTTON",
                label: c.content.label,
                activityId: c.activityId,
              },
            ]
          : c.type === "IMAGE"
            ? [
                {
                  id: c.id,
                  kind: "IMAGE",
                  imageId: c.content.imageId,
                  version: c.content.version,
                  alt: c.content.alt,
                  activityId: c.activityId,
                },
              ]
            : [],
    ),
  );
  /** Every text box of the page (top level and inside groups): the pool linked drag-and-drop targets come from. */
  const pageTextInputBlocks = blocks.flatMap((b) =>
    (b.type === "GROUP" ? b.children : [b]).flatMap((c) =>
      c.type === "TEXT_INPUT" ? [c] : [],
    ),
  );
  const pageTextInputs: LinkableBlock[] = blocks.flatMap((b) =>
    (b.type === "GROUP" ? b.children : [b]).flatMap((c) =>
      c.type === "TEXT_INPUT"
        ? [{ id: c.id, label: c.content.label, activityId: c.activityId }]
        : [],
    ),
  );
  /** Every button, text and image block of the page (top level and inside groups): the pool matching items come from. */
  const pageItemBlocks = blocks.flatMap((b) =>
    (b.type === "GROUP" ? b.children : [b]).flatMap((c) =>
      c.type === "BUTTON" || c.type === "TEXT" || c.type === "IMAGE" ? [c] : [],
    ),
  );
  const itemLabel = (c: (typeof pageItemBlocks)[number]): string => {
    if (c.type === "BUTTON") return c.content.label;
    if (c.type === "IMAGE")
      return (
        c.content.alt || c.content.caption || t("pageBlocks.matchingImage")
      );
    const text = richTextPlain(c.content);
    return text.length > 40 ? `${text.slice(0, 40)}…` : text;
  };
  const pageItemOptions: LinkableBlock[] = pageItemBlocks.map((c) => ({
    id: c.id,
    label: itemLabel(c),
    activityId: c.activityId,
  }));
  const atLimit = totalBlocks >= PAGE_BLOCK_MAX;
  const errorMessage = (e: unknown, fallback: string): string => {
    const err = e as ApiError | undefined;
    if (err?.error === "LESSON_PAGE_BLOCK_LIMIT_REACHED") {
      return t("pageBlocks.limit", { max: PAGE_BLOCK_MAX });
    }
    if (err?.error === "ACTIVITY_FULL") {
      return t("pageBlocks.activityFull", { max: ACTIVITY_MAX_ANSWERS });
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

  const save = async (doc: RichTextDoc & BlockAudioRef) => {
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

  /** Appends a default flip card (empty back, so not shown to visitors yet) and opens it for editing. */
  const addFlipCard = (parent: string | null) =>
    addBlock(
      () => createFlipCardBlock(pageId, undefined, parent ?? undefined),
      true,
    );

  /** Appends an empty text input block; it stays movable at once, Edit sets its label. */
  const addTextInput = (parent: string | null) =>
    addBlock(
      () => createTextInputBlock(pageId, undefined, parent ?? undefined),
      false,
    );

  /** Appends an empty activity and opens its question for editing. */
  const addActivity = () => addBlock(() => createActivityBlock(pageId), true);

  /** Appends a draft fill-in activity (no accepted answers yet) and opens it for editing. */
  const addFillAnswer = () =>
    addBlock(() => createFillAnswerBlock(pageId), true);

  /** Appends an empty multi-blank activity (no gaps yet) and opens it for editing. */
  const addMultiBlank = () =>
    addBlock(() => createMultiBlankBlock(pageId), true);

  /** Appends an empty linked drag-and-drop activity (nothing linked yet) and opens it for editing. */
  const addLinkedDragDrop = () =>
    addBlock(() => createLinkedDragDropBlock(pageId), true);

  /** Appends an empty matching activity (nothing linked yet) and opens it for editing. */
  const addMatching = () => addBlock(() => createMatchingBlock(pageId), true);

  /** Appends an empty sort activity (nothing linked yet) and opens it for editing. */
  const addSort = () => addBlock(() => createSortBlock(pageId), true);
  /** Appends an empty classify activity (nothing linked yet) and opens it for editing. */
  const addClassify = () => addBlock(() => createClassifyBlock(pageId), true);
  /** Appends an empty find-the-errors activity (nothing linked yet) and opens it for editing. */
  const addFindErrors = () =>
    addBlock(() => createFindErrorsBlock(pageId), true);
  /** Appends an empty chat and opens it for editing. */
  const addChat = () => addBlock(() => createChatBlock(pageId), true);
  /** Appends an empty face-to-face scene and opens it for editing. */
  const addScene = () => addBlock(() => createSceneBlock(pageId), true);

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

  const saveFlipCard = async (value: FlipCardContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateFlipCardBlock(editing, value);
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

  const saveActivityDetails = async (value: ActivityContent) => {
    const activity =
      editing && editing !== NEW ? findBlock(editing) : undefined;
    if (!activity || activity.type !== "ACTIVITY") return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateActivityBlock(activity.id, value);
      await load();
      stopEditing();
    } catch (e) {
      setSaveError(errorMessage(e, t("pageBlocks.saveError")));
    } finally {
      setSaving(false);
    }
  };

  const saveLinkedDragDrop = async (value: LinkedDragDropContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateLinkedDragDropBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      const err = e as ApiError | undefined;
      setSaveError(
        err?.error === "ACTIVITY_FULL"
          ? t("pageBlocks.linkedDragDropFull", {
              max: LINKED_DRAG_DROP_MAX_ITEMS,
            })
          : errorMessage(e, t("pageBlocks.saveError")),
      );
    } finally {
      setSaving(false);
    }
  };

  const saveMatching = async (value: MatchingContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateMatchingBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      const err = e as ApiError | undefined;
      setSaveError(
        err?.error === "ACTIVITY_FULL"
          ? t("pageBlocks.matchingFull", { max: MATCHING_MAX_ITEMS })
          : errorMessage(e, t("pageBlocks.saveError")),
      );
    } finally {
      setSaving(false);
    }
  };

  const saveSort = async (value: SortContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateSortBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      const err = e as ApiError | undefined;
      setSaveError(
        err?.error === "ACTIVITY_FULL"
          ? t("pageBlocks.sortFull", { max: SORT_MAX_ITEMS })
          : errorMessage(e, t("pageBlocks.saveError")),
      );
    } finally {
      setSaving(false);
    }
  };

  const saveFindErrors = async (value: FindErrorsContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateFindErrorsBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      const err = e as ApiError | undefined;
      setSaveError(
        err?.error === "ACTIVITY_FULL"
          ? t("pageBlocks.findErrorsFull", { max: FIND_ERRORS_MAX_ITEMS })
          : errorMessage(e, t("pageBlocks.saveError")),
      );
    } finally {
      setSaving(false);
    }
  };

  /** A chat or a scene. */
  const saveConversation = async (update: (id: string) => Promise<unknown>) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await update(editing);
      await load();
      stopEditing();
    } catch (e) {
      const err = e as ApiError | undefined;
      setSaveError(
        err?.error === "ACTIVITY_FULL"
          ? t("pageBlocks.chatFull", { max: CHAT_MAX_MESSAGES })
          : errorMessage(e, t("pageBlocks.saveError")),
      );
    } finally {
      setSaving(false);
    }
  };

  const saveChat = (value: ChatContent) =>
    saveConversation((id) => updateChatBlock(id, value));
  const saveScene = (value: SceneContent) =>
    saveConversation((id) => updateSceneBlock(id, value));

  const saveClassify = async (value: ClassifyContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateClassifyBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      const err = e as ApiError | undefined;
      setSaveError(
        err?.error === "ACTIVITY_FULL"
          ? t("pageBlocks.classifyFull", {
              categories: CLASSIFY_MAX_CATEGORIES,
              items: CLASSIFY_MAX_ITEMS,
            })
          : errorMessage(e, t("pageBlocks.saveError")),
      );
    } finally {
      setSaving(false);
    }
  };

  const saveMultiBlank = async (value: MultiBlankContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateMultiBlankBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      setSaveError(errorMessage(e, t("pageBlocks.saveError")));
    } finally {
      setSaving(false);
    }
  };

  const saveFillAnswer = async (value: FillAnswerContent) => {
    if (!editing || editing === NEW) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateFillAnswerBlock(editing, value);
      await load();
      stopEditing();
    } catch (e) {
      setSaveError(errorMessage(e, t("pageBlocks.saveError")));
    } finally {
      setSaving(false);
    }
  };

  const saveImage = async (
    value: { alt: string; caption: string } & BlockAudioRef,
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
    return {
      rows: rows.map((row) => row.map((b) => b.id)),
      groups,
      // Activities hold nothing (their answers are linked buttons) and never go into a group; the
      // other activity types are top level only, too.
      noGroup: blocks
        .filter(
          (b) =>
            b.type === "ACTIVITY" ||
            b.type === "FILL_ANSWER" ||
            b.type === "MULTI_BLANK" ||
            b.type === "MATCHING" ||
            b.type === "SORT" ||
            b.type === "CLASSIFY" ||
            b.type === "FIND_ERRORS" ||
            b.type === "CHAT" ||
            b.type === "SCENE" ||
            b.type === "DRAG_DROP_LINKED",
        )
        .map((b) => b.id),
    };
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
      contentSaved.current?.();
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
      contentSaved.current?.();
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

  /** Any block of the page by id (children of groups included). */
  const blockById = findBlock;

  /** The activity a linked button belongs to, as a short name for the badge. */
  const activityName = (activityId: string): string => {
    const a = blocks.find((b) => b.id === activityId);
    if (
      !a ||
      (a.type !== "ACTIVITY" &&
        a.type !== "DRAG_DROP_LINKED" &&
        a.type !== "MATCHING" &&
        a.type !== "SORT" &&
        a.type !== "CLASSIFY" &&
        a.type !== "FIND_ERRORS" &&
        a.type !== "MULTI_BLANK")
    )
      return "";
    return a.content.prompt
      ? a.content.prompt.length > 40
        ? `${a.content.prompt.slice(0, 40)}…`
        : a.content.prompt
      : t("pageBlocks.block", { n: a.position });
  };

  /** A category group's 1-based place among its classify activity's categories (spec 087). */
  const categoryPositionOf = (activityId: string, groupId: string): number => {
    const a = blocks.find((b) => b.id === activityId);
    return a?.type === "CLASSIFY"
      ? a.content.categoryIds.indexOf(groupId) + 1
      : 0;
  };

  /** The badge of a find-the-errors item (spec 089), noting when it is one of the errors. */
  const findErrorsBadge = (activityId: string, blockId: string): string => {
    const a = blocks.find((b) => b.id === activityId);
    const wrong =
      a?.type === "FIND_ERRORS" &&
      a.content.items.some((i) => i.id === blockId && i.wrong);
    return wrong
      ? `${t("pageBlocks.findErrorsItemBadge")} · ${t("pageBlocks.findErrorsErrorTag")}`
      : t("pageBlocks.findErrorsItemBadge");
  };

  /** A sort item's 1-based place in its activity's correct order (spec 086). */
  const sortPositionOf = (activityId: string, blockId: string): number => {
    const a = blocks.find((b) => b.id === activityId);
    return a?.type === "SORT" ? a.content.itemIds.indexOf(blockId) + 1 : 0;
  };

  /** The editor of a leaf block being edited, or its normal view. */
  const renderLeafBody = (block: AdminLeafBlock) => {
    if (block.type === "FLIP_CARD") {
      return editing === block.id ? (
        <FlipCardBlockEditor
          id={block.id}
          initial={block.content}
          onSave={saveFlipCard}
          saving={saving}
          error={saveError}
          onCancel={cancelEditing}
          onDirtyChange={handleDirty}
        />
      ) : (
        <FlipCardBlockCard id={block.id} content={block.content} />
      );
    }
    if (editing !== block.id) {
      return (
        <>
          {block.activityId && (
            <p className="mb-2 flex flex-wrap items-center gap-1 text-xs">
              <span className="rounded bg-blue-100 px-1.5 py-0.5 font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                {block.activityRole === "FIND_ITEM"
                  ? findErrorsBadge(block.activityId, block.id)
                  : block.activityRole === "CLASSIFY_ITEM"
                    ? t("pageBlocks.classifyItemBadge")
                    : block.activityRole === "SORT"
                      ? t("pageBlocks.sortBadge", {
                          n: sortPositionOf(block.activityId, block.id),
                        })
                      : block.activityRole === "LEFT"
                        ? t("pageBlocks.matchingLeftBadge")
                        : block.activityRole === "RIGHT"
                          ? t("pageBlocks.matchingRightBadge")
                          : block.activityRole === "ITEM"
                            ? t("pageBlocks.linkedDragDropItemBadge")
                            : block.activityRole === "INPUT"
                              ? t("pageBlocks.fillAnswerInputBadge")
                              : block.activityRole === "BLANK"
                                ? t("pageBlocks.multiBlankBlankBadge")
                                : block.activityRole === "TARGET"
                                  ? t("pageBlocks.linkedDragDropTargetBadge")
                                  : t("pageBlocks.activityLinkedBadge")}
              </span>
              <span className="text-muted-foreground">
                {activityName(block.activityId)}
              </span>
            </p>
          )}
          <BlockView block={block} />
        </>
      );
    }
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
      ...(block.type === "GROUP" ||
      block.type === "ACTIVITY" ||
      block.type === "FILL_ANSWER" ||
      block.type === "MULTI_BLANK" ||
      block.type === "MATCHING" ||
      block.type === "SORT" ||
      block.type === "CLASSIFY" ||
      block.type === "FIND_ERRORS" ||
      block.type === "CHAT" ||
      block.type === "SCENE" ||
      block.type === "DRAG_DROP_LINKED"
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
        badge={
          group.activityId && group.activityRole === "CATEGORY"
            ? {
                text: t("pageBlocks.classifyCategoryBadge", {
                  n: categoryPositionOf(group.activityId, group.id),
                }),
                activity: activityName(group.activityId),
              }
            : undefined
        }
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
                onClick={() => void addFlipCard(group.id)}
              >
                <RotateCw className="mr-1 h-3 w-3" />
                {t("pageBlocks.addFlipCard")}
              </Button>
              {!isTheory && (
                <>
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
                </>
              )}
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
            <div className={GROUP_ROW_GRID_CLASSES[row.length] ?? ""}>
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

  const renderActivity = (activity: AdminActivityBlock) => {
    // Spec 088: answers are buttons or images, mixed, in answer order.
    const linked = activity.content.answerIds.flatMap((id) => {
      const b = blockById(id);
      return b && (b.type === "BUTTON" || b.type === "IMAGE") ? [b] : [];
    });
    const answerOptions = new Map(pageAnswerOptions.map((o) => [o.id, o]));
    const linkedOptions = linked.flatMap((b) => {
      const option = answerOptions.get(b.id);
      return option ? [option] : [];
    });
    const hasCorrect = linked.some(
      (c) => c.id === activity.content.correctButtonId,
    );
    const complete = linked.length >= ACTIVITY_MIN_ANSWERS && hasCorrect;
    return (
      <ActivityBlockCard
        prompt={activity.content.prompt}
        explanation={activity.content.explanation}
        answerCount={linked.length}
        hasCorrect={hasCorrect}
        details={
          editing === activity.id ? (
            <ActivityDetailsEditor
              activityId={activity.id}
              initial={activity.content}
              options={pageAnswerOptions}
              saving={saving}
              error={saveError}
              onSave={saveActivityDetails}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          complete ? (
            <ActivityProvider
              key={JSON.stringify(activity.content)}
              check={(id, answerId) =>
                activityChecker(id, activity.content)(answerId)
              }
              soundIds={
                new Set(activity.content.soundOnCorrect ? [activity.id] : [])
              }
              clips={Object.fromEntries(
                linked.flatMap((c) => {
                  const clip = audioOf(c.content);
                  return clip ? [[c.id, clip.url]] : [];
                }),
              )}
            >
              <ActivityBlockView
                activityId={activity.id}
                content={activity.content}
                answers={linked.map((c) =>
                  c.type === "IMAGE"
                    ? { id: c.id, kind: "IMAGE" as const, content: c.content }
                    : { id: c.id, kind: "BUTTON" as const, content: c.content },
                )}
              />
            </ActivityProvider>
          ) : undefined
        }
      >
        {linkedOptions.map((b, i) => (
          <p
            key={b.id}
            className="flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm"
          >
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("pageBlocks.activityAnswer", { n: i + 1 })}
            </span>
            <AnswerOptionLabel option={b} />
            {activity.content.correctButtonId === b.id && (
              <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-200">
                {t("pageBlocks.activityCorrectTag")}
              </span>
            )}
          </p>
        ))}
      </ActivityBlockCard>
    );
  };

  const renderFillAnswer = (block: AdminFillAnswerBlock) => {
    const input = pageTextInputBlocks.find(
      (b) => b.id === block.content.inputId,
    );
    const missing = fillAnswerMissing(
      block.content,
      new Set(pageTextInputBlocks.map((b) => b.id)),
    );
    return (
      <FillAnswerBlockCard
        prompt={block.content.prompt}
        inputLabel={input ? input.content.label : null}
        answers={block.content.answers}
        explanation={block.content.explanation}
        details={
          editing === block.id ? (
            <FillAnswerEditor
              activityId={block.id}
              textInputs={pageTextInputs}
              initial={block.content}
              saving={saving}
              error={saveError}
              onSave={saveFillAnswer}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          missing.length === 0 && input ? (
            <FillAnswerPreview
              key={JSON.stringify(block.content)}
              activityId={block.id}
              content={block.content}
              input={input.content}
            />
          ) : undefined
        }
      />
    );
  };

  const renderMultiBlank = (block: AdminMultiBlankBlock) => {
    const boxes = new Map(
      pageTextInputBlocks.map((b) => [b.id, b.content] as const),
    );
    const missing = multiBlankMissing(block.content, new Set(boxes.keys()));
    return (
      <MultiBlankBlockCard
        prompt={block.content.prompt}
        explanation={block.content.explanation}
        blanks={block.content.blanks.map((b) => ({
          label: boxes.has(b.inputId) ? boxes.get(b.inputId)!.label : null,
          answers: b.acceptedAnswers,
        }))}
        missing={missing}
        details={
          editing === block.id ? (
            <MultiBlankEditor
              activityId={block.id}
              textInputs={pageTextInputs}
              initial={block.content}
              saving={saving}
              error={saveError}
              onSave={saveMultiBlank}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          missing.length === 0 ? (
            <MultiBlankPreview
              key={JSON.stringify(block.content)}
              activityId={block.id}
              content={block.content}
              inputs={boxes}
            />
          ) : undefined
        }
      />
    );
  };

  const renderMatching = (block: AdminMatchingBlock) => {
    const byId = new Map(pageItemBlocks.map((b) => [b.id, b] as const));
    const missing = matchingMissing(block.content, new Set(byId.keys()));
    const nameOf = (id: string) => itemLabel(byId.get(id)!);
    const leftExisting = block.content.leftIds.filter((id) => byId.has(id));
    const rightExisting = block.content.rightIds.filter((id) => byId.has(id));
    const paired = new Set(block.content.pairs.map((p) => p.rightId));
    const items = new Map<string, MatchingItemBlock>();
    byId.forEach((b, id) => {
      if (b.type === "BUTTON")
        items.set(id, { type: "BUTTON", content: b.content });
      else if (b.type === "TEXT")
        items.set(id, { type: "TEXT", content: b.content });
      else items.set(id, { type: "IMAGE", content: b.content });
    });
    return (
      <MatchingBlockCard
        prompt={block.content.prompt}
        explanation={block.content.explanation}
        pairs={leftExisting.map((l) => {
          const r = block.content.pairs.find((p) => p.leftId === l)?.rightId;
          return {
            left: nameOf(l),
            right: r !== undefined && byId.has(r) ? nameOf(r) : null,
          };
        })}
        distractors={rightExisting.filter((r) => !paired.has(r)).map(nameOf)}
        rightCount={rightExisting.length}
        missing={missing}
        details={
          editing === block.id ? (
            <MatchingEditor
              activityId={block.id}
              initial={block.content}
              options={pageItemOptions}
              saving={saving}
              error={saveError}
              onSave={saveMatching}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          missing.length === 0 ? (
            <MatchingPreview
              key={JSON.stringify(block.content)}
              activityId={block.id}
              content={block.content}
              items={items}
            />
          ) : undefined
        }
      />
    );
  };

  const renderSort = (block: AdminSortBlock) => {
    const byId = new Map(pageItemBlocks.map((b) => [b.id, b] as const));
    const items = new Map<string, AnyPageBlock>(
      byId as Map<string, AnyPageBlock>,
    );
    const missing = sortMissing(block.content.itemIds, items);
    const existing = block.content.itemIds.filter((id) => byId.has(id));
    return (
      <SortBlockCard
        prompt={block.content.prompt}
        explanation={block.content.explanation}
        items={existing.map((id) => itemLabel(byId.get(id)!))}
        missing={missing}
        details={
          editing === block.id ? (
            <SortEditor
              activityId={block.id}
              initial={block.content}
              options={pageItemOptions}
              saving={saving}
              error={saveError}
              onSave={saveSort}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          missing.length === 0 ? (
            <SortPreview
              key={JSON.stringify(block.content)}
              activityId={block.id}
              content={block.content}
              items={items}
            />
          ) : undefined
        }
      />
    );
  };

  /** The name learners see for a category group of a classify activity (spec 087). */
  const categoryNameOf = (groupId: string, index: number): string => {
    const g = blocks.find((b) => b.id === groupId);
    return classifyCategoryName(
      g?.type === "GROUP" ? g : undefined,
      index,
      (n) => t("pageBlocks.classifyCategoryDefault", { n }),
    );
  };

  /** Every group of the page, labelled with the name it would have as a category. */
  const groupOptions: LinkableBlock[] = blocks.flatMap((b) =>
    b.type === "GROUP"
      ? [
          {
            id: b.id,
            label: `${t("pageBlocks.block", { n: b.position })} · ${categoryNameOf(b.id, 0)}`,
            activityId: b.activityId,
          },
        ]
      : [],
  );

  const renderFindErrors = (block: AdminFindErrorsBlock) => {
    const byId = new Map(pageItemBlocks.map((b) => [b.id, b] as const));
    const pageBlocks = blocks as AnyPageBlock[];
    const problems = findErrorsProblems(block.content.items, pageBlocks);
    const linked = new Map(block.content.items.map((i) => [i.id, i]));
    const existing = block.content.items.filter((i) => byId.has(i.id));
    const readingOrder = existingFindErrorsItems(
      block.content.items,
      pageBlocks,
    );
    return (
      <FindErrorsBlockCard
        prompt={block.content.prompt}
        explanation={block.content.explanation}
        items={existing.map((i) => ({
          label: itemLabel(byId.get(i.id)!),
          wrong: i.wrong,
          correction: i.correction,
        }))}
        problems={problems}
        details={
          editing === block.id ? (
            <FindErrorsEditor
              activityId={block.id}
              initial={block.content}
              options={pageItemOptions}
              saving={saving}
              error={saveError}
              onSave={saveFindErrors}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          problems.length === 0 ? (
            <FindErrorsPreview
              key={JSON.stringify(block.content)}
              activityId={block.id}
              content={block.content}
              items={readingOrder
                .filter((id) => linked.has(id))
                .map((id) => byId.get(id) as AnyPageBlock)}
            />
          ) : undefined
        }
      />
    );
  };

  const renderChat = (block: AdminChatBlock) => (
    <ChatBlockCard
      content={block.content}
      details={
        editing === block.id ? (
          <ChatEditor
            activityId={block.id}
            initial={block.content}
            saving={saving}
            error={saveError}
            onSave={saveChat}
            onCancel={cancelEditing}
            onDirtyChange={handleDirty}
          />
        ) : undefined
      }
      preview={
        <ChatPreview
          key={JSON.stringify(block.content)}
          activityId={block.id}
          content={block.content}
        />
      }
    />
  );

  const renderScene = (block: AdminSceneBlock) => (
    <ChatBlockCard
      content={block.content}
      details={
        editing === block.id ? (
          <SceneEditor
            activityId={block.id}
            initial={block.content}
            saving={saving}
            error={saveError}
            onSave={saveScene}
            onCancel={cancelEditing}
            onDirtyChange={handleDirty}
          />
        ) : undefined
      }
      preview={
        <ChatPreview
          key={JSON.stringify(block.content)}
          activityId={block.id}
          content={block.content}
        />
      }
    />
  );

  const renderClassify = (block: AdminClassifyBlock) => {
    const placed = flattenBlocks(blocks as AnyPageBlock[]);
    const byId = new Map(pageItemBlocks.map((b) => [b.id, b] as const));
    const problems = classifyProblems(block.content, placed);
    const categoryIds = existingCategories(block.content.categoryIds, placed);
    const order = itemOrder(
      block.content.items.map((i) => i.id),
      placed,
    );
    const categoryOf = new Map(
      block.content.items.map((i) => [i.id, i.categoryId] as const),
    );
    const categories = categoryIds.map((id) => ({
      id,
      name: categoryNameOf(id, block.content.categoryIds.indexOf(id)),
      items: order
        .filter((item) => categoryOf.get(item) === id)
        .map((item) => itemLabel(byId.get(item)!)),
    }));
    const unassigned = order
      .filter((item) => {
        const c = categoryOf.get(item) ?? null;
        return c === null || !categoryIds.includes(c);
      })
      .map((item) => itemLabel(byId.get(item)!));
    return (
      <ClassifyBlockCard
        prompt={block.content.prompt}
        explanation={block.content.explanation}
        categories={categories}
        unassigned={unassigned}
        itemCount={order.length}
        problems={problems}
        details={
          editing === block.id ? (
            <ClassifyEditor
              activityId={block.id}
              initial={block.content}
              categoryOptions={groupOptions}
              itemOptions={pageItemOptions}
              saving={saving}
              error={saveError}
              onSave={saveClassify}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          problems.length === 0 ? (
            <ClassifyPreview
              key={JSON.stringify(block.content)}
              activityId={block.id}
              content={block.content}
              categories={categories}
              items={order.map((id) => byId.get(id) as AnyPageBlock)}
            />
          ) : undefined
        }
      />
    );
  };

  const renderLinkedDragDrop = (block: AdminLinkedDragDropBlock) => {
    const buttonsById = new Map(
      blocks
        .flatMap((b) => (b.type === "GROUP" ? b.children : [b]))
        .flatMap((c) => (c.type === "BUTTON" ? [[c.id, c] as const] : [])),
    );
    const boxesById = new Map(
      blocks
        .flatMap((b) => (b.type === "GROUP" ? b.children : [b]))
        .flatMap((c) => (c.type === "TEXT_INPUT" ? [[c.id, c] as const] : [])),
    );
    const items = block.content.itemIds.flatMap((id) => {
      const b = buttonsById.get(id);
      return b ? [{ id, content: b.content }] : [];
    });
    const targets = block.content.targets.flatMap((tg) => {
      const b = boxesById.get(tg.id);
      return b ? [{ id: tg.id, content: b.content }] : [];
    });
    const missing = linkedDragDropMissing(
      block.content,
      new Set(buttonsById.keys()),
      new Set(boxesById.keys()),
    );
    return (
      <LinkedDragDropBlockCard
        prompt={block.content.prompt}
        explanation={block.content.explanation}
        itemLabels={items.map((i) => i.content.label)}
        targetLabels={targets.map((tg) => tg.content.label)}
        missing={missing}
        details={
          editing === block.id ? (
            <LinkedDragDropEditor
              activityId={block.id}
              initial={block.content}
              buttons={pageButtons}
              textInputs={pageTextInputs}
              saving={saving}
              error={saveError}
              onSave={saveLinkedDragDrop}
              onCancel={cancelEditing}
              onDirtyChange={handleDirty}
            />
          ) : undefined
        }
        preview={
          missing.length === 0 ? (
            <LinkedDragDropPreview
              key={JSON.stringify(block.content)}
              activityId={block.id}
              content={block.content}
              items={items}
              targets={targets}
            />
          ) : undefined
        }
      />
    );
  };

  // One audio player for the whole builder (spec 081): block cards, editors and the library share it.
  return (
    <PageAudioProvider>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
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
            onClick={() => void addFlipCard(null)}
            disabled={busy || atLimit}
          >
            <RotateCw className="mr-2 h-4 w-4" />
            {t("pageBlocks.addFlipCard")}
          </Button>
          {!isTheory && (
            <>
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
                onClick={() => void addActivity()}
                disabled={busy || atLimit}
              >
                <ListChecks className="mr-2 h-4 w-4" />
                {t("pageBlocks.addActivity")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addFillAnswer()}
                disabled={busy || atLimit}
              >
                <PenLine className="mr-2 h-4 w-4" />
                {t("pageBlocks.addFillAnswer")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addMultiBlank()}
                disabled={busy || atLimit}
              >
                <Brackets className="mr-2 h-4 w-4" />
                {t("pageBlocks.addMultiBlank")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addMatching()}
                disabled={busy || atLimit}
              >
                <ArrowLeftRight className="mr-2 h-4 w-4" />
                {t("pageBlocks.addMatching")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addSort()}
                disabled={busy || atLimit}
              >
                <ArrowDownUp className="mr-2 h-4 w-4" />
                {t("pageBlocks.addSort")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addClassify()}
                disabled={busy || atLimit}
              >
                <Shapes className="mr-2 h-4 w-4" />
                {t("pageBlocks.addClassify")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addFindErrors()}
                disabled={busy || atLimit}
              >
                <ScanSearch className="mr-2 h-4 w-4" />
                {t("pageBlocks.addFindErrors")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addChat()}
                disabled={busy || atLimit}
              >
                <MessagesSquare className="mr-2 h-4 w-4" />
                {t("pageBlocks.addChat")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addScene()}
                disabled={busy || atLimit}
              >
                <Speech className="mr-2 h-4 w-4" />
                {t("pageBlocks.addScene")}
              </Button>
              <Button
                variant="outline"
                onClick={() => void addLinkedDragDrop()}
                disabled={busy || atLimit}
              >
                <Link2 className="mr-2 h-4 w-4" />
                {t("pageBlocks.addLinkedDragDrop")}
              </Button>
              <Button
                variant="outline"
                onClick={() => setImportOpen(true)}
                disabled={busy || layoutSaving || atLimit}
              >
                <ClipboardPaste className="mr-2 h-4 w-4" />
                {t("activityImport.open")}
              </Button>
            </>
          )}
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
        {actionError && (
          <p className="text-sm text-destructive">{actionError}</p>
        )}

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
                              <BesideDropZone
                                targetId={block.id}
                                side="right"
                              />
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
                          : block.type === "ACTIVITY"
                            ? renderActivity(block)
                            : block.type === "FILL_ANSWER"
                              ? renderFillAnswer(block)
                              : block.type === "MULTI_BLANK"
                                ? renderMultiBlank(block)
                                : block.type === "MATCHING"
                                  ? renderMatching(block)
                                  : block.type === "SORT"
                                    ? renderSort(block)
                                    : block.type === "CLASSIFY"
                                      ? renderClassify(block)
                                      : block.type === "FIND_ERRORS"
                                        ? renderFindErrors(block)
                                        : block.type === "CHAT"
                                          ? renderChat(block)
                                          : block.type === "SCENE"
                                            ? renderScene(block)
                                            : block.type === "DRAG_DROP_LINKED"
                                              ? renderLinkedDragDrop(block)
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

        <ActivityImportDialog
          pageId={pageId}
          open={importOpen}
          onOpenChange={setImportOpen}
          onImported={(list) => {
            setBlocks(list);
            contentSaved.current?.();
          }}
        />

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
                  : toDelete?.type === "ACTIVITY"
                    ? t("pageBlocks.deleteActivityTitle")
                    : toDelete?.type === "FILL_ANSWER"
                      ? t("pageBlocks.deleteFillAnswerTitle")
                      : toDelete?.type === "MULTI_BLANK" ||
                          toDelete?.type === "MATCHING" ||
                          toDelete?.type === "SORT" ||
                          toDelete?.type === "CLASSIFY" ||
                          toDelete?.type === "FIND_ERRORS" ||
                          toDelete?.type === "CHAT" ||
                          toDelete?.type === "SCENE"
                        ? t("pageBlocks.deleteMultiBlankTitle")
                        : toDelete?.type === "DRAG_DROP_LINKED"
                          ? t("pageBlocks.deleteLinkedDragDropTitle")
                          : t("pageBlocks.deleteTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {toDelete?.type === "GROUP"
                  ? t("pageBlocks.deleteGroupBody", {
                      count: toDelete.children.length,
                    })
                  : toDelete?.type === "ACTIVITY"
                    ? t("pageBlocks.deleteActivityBody")
                    : toDelete?.type === "MATCHING"
                      ? t("pageBlocks.deleteMatchingBody")
                      : toDelete?.type === "SORT"
                        ? t("pageBlocks.deleteSortBody")
                        : toDelete?.type === "FIND_ERRORS"
                          ? t("pageBlocks.deleteFindErrorsBody")
                          : toDelete?.type === "CHAT"
                            ? t("pageBlocks.deleteChatBody")
                            : toDelete?.type === "SCENE"
                              ? t("pageBlocks.deleteSceneBody")
                              : toDelete?.type === "CLASSIFY"
                                ? t("pageBlocks.deleteClassifyBody")
                                : toDelete?.type === "DRAG_DROP_LINKED"
                                  ? t("pageBlocks.deleteLinkedDragDropBody")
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
    </PageAudioProvider>
  );
}
