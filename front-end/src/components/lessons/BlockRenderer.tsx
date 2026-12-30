import { createContext, useContext, useMemo, type ComponentProps } from "react";
import {
  activityChecker,
  fillAnswerActions,
  matchingActions,
  multiBlankCheck,
  groupIntoRows,
  richTextPlain,
  type PageBlock,
} from "@/lib/pageBlocks";
import { audioOf } from "@/lib/lessonAudio";
import { cn } from "@/lib/utils";
import { GroupBlockFrame } from "./GroupBlockView";
import { ButtonBlockView } from "./ButtonBlockView";
import { ActivityBlockView, ActivityFeedback } from "./ActivityBlockView";
import { ActivityProvider, useActivity } from "./ActivityContext";
import {
  LinkedDragDropProvider,
  useLinkedDragDropContext,
} from "./LinkedDragDropContext";
import { LinkedDragDropBlockView } from "./LinkedDragDropBlockView";
import { LinkedItemButton } from "./LinkedItemButton";
import { LinkedTargetBox } from "./LinkedTargetBox";
import { FillAnswerBlockView } from "./FillAnswerBlockView";
import { MultiBlankBlockView } from "./MultiBlankBlockView";
import { LinkedBlankBox } from "./LinkedBlankBox";
import { MatchingBlockView } from "./MatchingBlockView";
import { MatchingItem } from "./MatchingItem";
import { MatchingProvider, useHasMatchingProvider } from "./MatchingContext";
import { SortBlockView } from "./SortBlockView";
import { SortItem } from "./SortItem";
import { SortProvider, useHasSortProvider } from "./SortContext";
import { ClassifyBlockView } from "./ClassifyBlockView";
import { ClassifyCategoryFrame } from "./ClassifyCategoryFrame";
import { ClassifyItem } from "./ClassifyItem";
import { ClassifyProvider, useHasClassifyProvider } from "./ClassifyContext";
import { ChatBlockView } from "./ChatBlockView";
import { SceneBlockView } from "./SceneBlockView";
import { FindErrorsBlockView } from "./FindErrorsBlockView";
import { FindErrorsItem } from "./FindErrorsItem";
import {
  FindErrorsProvider,
  useHasFindErrorsProvider,
} from "./FindErrorsContext";
import {
  MultiBlankProvider,
  useHasMultiBlankProvider,
} from "./MultiBlankContext";
import {
  FillAnswerProvider,
  useHasFillAnswerProvider,
} from "./FillAnswerContext";
import { LinkedAnswerBox } from "./LinkedAnswerBox";
import { ImageBlockView } from "./ImageBlockView";
import { CornerIconContext, ItemWithAudio } from "./ItemWithAudio";
import { LinkedImageAnswer } from "./LinkedImageAnswer";
import { FlipCardBlockView } from "./FlipCardBlockView";
import { TextInputBlockView } from "./TextInputBlockView";
import { RichTextDocument } from "./RichTextDocument";
import { GROUP_ROW_GRID_CLASSES, ROW_GRID_CLASSES } from "./rowGrid";

/**
 * For each button activity, the id of its last answer button in reading order (top level and
 * inside groups): the activity's feedback is shown right under that button.
 */
const FeedbackAnchors = createContext<ReadonlyMap<string, string>>(new Map());

function feedbackAnchors(blocks: PageBlock[]): Map<string, string> {
  const out = new Map<string, string>();
  visitChoiceAnswers(blocks, (activityId, blockId) =>
    out.set(activityId, blockId),
  );
  return out;
}

/**
 * Spec 088: each choice-activity answer's 1-based place among its activity's answers, in page
 * reading order — the generic name ("Respuesta N") of a decorative image answer. The public lesson
 * never carries the teacher's answer order, so reading order it is.
 */
const AnswerPositions = createContext<ReadonlyMap<string, number>>(new Map());

function answerPositions(blocks: PageBlock[]): Map<string, number> {
  const counts = new Map<string, number>();
  const out = new Map<string, number>();
  visitChoiceAnswers(blocks, (activityId, blockId) => {
    const n = (counts.get(activityId) ?? 0) + 1;
    counts.set(activityId, n);
    out.set(blockId, n);
  });
  return out;
}

/**
 * Visits every answer of a choice activity in reading order (top level, then a group's children in
 * place). Activity answers — buttons and, since spec 088, images — carry an activityId and no role
 * (matching/drag-and-drop/sort/classify pieces have one).
 */
function visitChoiceAnswers(
  blocks: PageBlock[],
  visit: (activityId: string, blockId: string) => void,
) {
  const walk = (b: PageBlock) => {
    if (
      (b.type === "BUTTON" || b.type === "IMAGE") &&
      b.activityId &&
      !b.activityRole
    ) {
      visit(b.activityId, b.id);
    } else if (b.type === "GROUP") {
      b.children.forEach(walk);
    }
  };
  blocks.forEach(walk);
}

/** An image linked as a choice-activity answer (spec 088), with its feedback place and number. */
function LinkedImage({
  activityId,
  block,
}: {
  activityId: string;
  block: Extract<PageBlock, { type: "IMAGE" }>;
}) {
  const isAnchor = useContext(FeedbackAnchors).get(activityId) === block.id;
  const position = useContext(AnswerPositions).get(block.id) ?? 1;
  return (
    <LinkedImageAnswer
      activityId={activityId}
      blockId={block.id}
      content={block.content}
      position={position}
      isAnchor={isAnchor}
    />
  );
}

/**
 * A button linked as an answer of an activity (spec 074): clicking it checks it; the result shows
 * on the button, and the activity's last answer button also carries the feedback underneath.
 * Inert when no ActivityProvider is around. Its clip, if any, plays only from its sound icon (spec 097),
 * or, with `soundOnCorrect`, only when it is the right answer.
 */
function LinkedButton({
  activityId,
  block,
}: {
  activityId: string;
  block: Extract<PageBlock, { type: "BUTTON" }>;
}) {
  const activity = useActivity(activityId);
  const status = activity?.status;
  const isAnchor = useContext(FeedbackAnchors).get(activityId) === block.id;
  const button = (
    <ButtonWithIcon
      block={block}
      disabled={activity?.locked}
      hideIcon={activity?.soundOnCorrect}
      state={
        status &&
        (status.kind === "correct" || status.kind === "wrong") &&
        status.id === block.id
          ? status.kind
          : null
      }
      onClick={activity ? () => void activity.choose(block.id) : undefined}
    />
  );
  if (!isAnchor || !activity) return button;
  return (
    <>
      {button}
      <ActivityFeedback activityId={activityId} />
    </>
  );
}

/** A button that belongs to an activity: clicking it never plays its clip, the icon beside it does. */
function ButtonWithIcon({
  block,
  hideIcon,
  ...props
}: {
  block: Extract<PageBlock, { type: "BUTTON" }>;
  hideIcon?: boolean;
} & Pick<
  ComponentProps<typeof ButtonBlockView>,
  "disabled" | "state" | "onClick"
>) {
  return (
    <ItemWithAudio
      blockId={block.id}
      content={block.content}
      name={block.content.label}
      layout="center"
      className="my-6"
      hideIcon={hideIcon}
    >
      <ButtonBlockView content={block.content} {...props} />
    </ItemWithAudio>
  );
}

/** A text box in any of its roles, with its sound icon (spec 097). */
function TextInputView({
  block,
}: {
  block: Extract<PageBlock, { type: "TEXT_INPUT" }>;
}) {
  return (
    <ItemWithAudio
      blockId={block.id}
      content={block.content}
      name={block.content.label}
      layout="field"
      className="my-6"
    >
      <TextInputByRole block={block} />
    </ItemWithAudio>
  );
}

function TextInputByRole({
  block,
}: {
  block: Extract<PageBlock, { type: "TEXT_INPUT" }>;
}) {
  // Each role is interactive only inside its activity's page-level provider (specs 075, 076).
  const linked = useLinkedDragDropContext();
  const fill = useHasFillAnswerProvider();
  const multi = useHasMultiBlankProvider();
  if (linked && block.activityId && block.activityRole === "TARGET") {
    return (
      <LinkedTargetBox
        activityId={block.activityId}
        blockId={block.id}
        content={block.content}
      />
    );
  }
  if (block.activityId && block.activityRole === "INPUT" && fill) {
    return (
      <LinkedAnswerBox activityId={block.activityId} content={block.content} />
    );
  }
  if (block.activityId && block.activityRole === "BLANK" && multi) {
    return (
      <LinkedBlankBox
        activityId={block.activityId}
        blockId={block.id}
        content={block.content}
      />
    );
  }
  return <TextInputBlockView content={block.content} />;
}

/** The view of one block, shared by the public page and the builder preview. */
export function BlockView({ block }: { block: PageBlock }) {
  // Linked drag-and-drop pieces are interactive only inside the page-level provider (spec 075).
  const linked = useLinkedDragDropContext();
  // Matching items (spec 077) are interactive only inside the page-level provider.
  const matching = useHasMatchingProvider();
  // Sort items (spec 086) likewise; the block shown in a place may be another item of the activity.
  const sorting = useHasSortProvider();
  // Classify items and category groups (spec 087) likewise.
  const classifying = useHasClassifyProvider();
  // Find-the-errors items (spec 089) likewise.
  const findingErrors = useHasFindErrorsProvider();
  if (
    findingErrors &&
    (block.type === "TEXT" ||
      block.type === "IMAGE" ||
      block.type === "BUTTON") &&
    block.activityId &&
    block.activityRole === "FIND_ITEM"
  ) {
    return (
      <FindErrorsItem
        activityId={block.activityId}
        blockId={block.id}
        block={block}
      />
    );
  }
  if (
    classifying &&
    (block.type === "TEXT" ||
      block.type === "IMAGE" ||
      block.type === "BUTTON") &&
    block.activityId &&
    block.activityRole === "CLASSIFY_ITEM"
  ) {
    return <ClassifyItem activityId={block.activityId} blockId={block.id} />;
  }
  if (
    classifying &&
    block.type === "GROUP" &&
    block.activityId &&
    block.activityRole === "CATEGORY"
  ) {
    // A category shows its frame even when empty: items are dropped into it.
    return (
      <ClassifyCategoryFrame
        activityId={block.activityId}
        categoryId={block.id}
        groupChildren={
          block.children.length > 0 ? (
            <div className="space-y-4 [&>*>*>*]:my-0">
              <GroupRows blocks={block.children} />
            </div>
          ) : undefined
        }
      />
    );
  }
  if (
    sorting &&
    (block.type === "TEXT" ||
      block.type === "IMAGE" ||
      block.type === "BUTTON") &&
    block.activityId &&
    block.activityRole === "SORT"
  ) {
    return <SortItem activityId={block.activityId} slotBlockId={block.id} />;
  }
  if (
    matching &&
    (block.type === "TEXT" ||
      block.type === "IMAGE" ||
      block.type === "BUTTON") &&
    block.activityId &&
    (block.activityRole === "LEFT" || block.activityRole === "RIGHT")
  ) {
    return (
      <MatchingItem
        activityId={block.activityId}
        blockId={block.id}
        side={block.activityRole}
        block={block}
      />
    );
  }
  if (block.type === "TEXT") {
    return (
      <ItemWithAudio
        blockId={block.id}
        content={block.content}
        name={richTextPlain(block.content)}
        layout="start"
      >
        <RichTextDocument doc={block.content} />
      </ItemWithAudio>
    );
  }
  if (block.type === "IMAGE") {
    return block.activityId && !block.activityRole ? (
      <LinkedImage activityId={block.activityId} block={block} />
    ) : (
      <ItemWithAudio
        blockId={block.id}
        content={block.content}
        name={block.content.alt}
        layout="center"
        className="my-4"
      >
        <ImageBlockView content={block.content} />
      </ItemWithAudio>
    );
  }
  if (block.type === "BUTTON") {
    if (linked && block.activityId && block.activityRole === "ITEM") {
      return (
        <LinkedItemButton
          activityId={block.activityId}
          blockId={block.id}
          content={block.content}
        />
      );
    }
    if (block.activityId) {
      return block.activityRole ? (
        <ButtonWithIcon block={block} />
      ) : (
        <LinkedButton activityId={block.activityId} block={block} />
      );
    }
    return <ButtonBlockView blockId={block.id} content={block.content} />;
  }
  if (block.type === "TEXT_INPUT") return <TextInputView block={block} />;
  if (block.type === "FLIP_CARD") {
    return <FlipCardBlockView id={block.id} content={block.content} />;
  }
  if (block.type === "ACTIVITY") {
    return <ActivityBlockView activityId={block.id} content={block.content} />;
  }
  if (block.type === "FILL_ANSWER") {
    // Public content is checked by the server; admin content (builder) is checked locally.
    const actions = fillAnswerActions(block.id, block.content);
    return (
      <FillAnswerBlockView
        activityId={block.id}
        content={block.content}
        check={actions.check}
        reveal={actions.reveal}
      />
    );
  }
  if (block.type === "MULTI_BLANK") {
    // Public content is checked by the server; admin content (builder) is checked locally.
    return (
      <MultiBlankBlockView
        activityId={block.id}
        content={block.content}
        check={multiBlankCheck(block.id, block.content)}
      />
    );
  }
  if (block.type === "MATCHING") {
    // Public content is checked by the server; admin content (builder) is checked locally.
    const actions = matchingActions(block.id, block.content);
    return (
      <MatchingBlockView
        activityId={block.id}
        content={block.content}
        check={actions.check}
        reveal={actions.reveal}
      />
    );
  }
  if (block.type === "SORT") {
    return <SortBlockView activityId={block.id} content={block.content} />;
  }
  if (block.type === "CLASSIFY") {
    return <ClassifyBlockView activityId={block.id} content={block.content} />;
  }
  if (block.type === "FIND_ERRORS") {
    return (
      <FindErrorsBlockView activityId={block.id} content={block.content} />
    );
  }
  if (block.type === "CHAT") {
    return <ChatBlockView activityId={block.id} content={block.content} />;
  }
  if (block.type === "SCENE") {
    return <SceneBlockView activityId={block.id} content={block.content} />;
  }
  if (block.type === "DRAG_DROP_LINKED") {
    return (
      <LinkedDragDropBlockView activityId={block.id} content={block.content} />
    );
  }
  if (block.type === "GROUP") {
    // An empty group shows nothing to visitors (no empty frame).
    if (block.children.length === 0) return null;
    // Inside the frame the blocks drop their own vertical margins (frame > row > cell > block):
    // the frame's padding and its gap between rows are the only spacing, so groups stay compact.
    return (
      <GroupBlockFrame
        className={cn(
          "relative [&>*>*>*]:my-0",
          isWordBank(block.children) && "space-y-2! [&>.grid]:gap-y-2!",
        )}
      >
        <CornerIconContext.Provider value={cornerIconBlock(block.children)}>
          <GroupRows blocks={block.children} />
        </CornerIconContext.Provider>
      </GroupBlockFrame>
    );
  }
  return null;
}

/** Only buttons that are pieces of an activity (to drag, pair, order…): its rows sit closer together. */
function isWordBank(blocks: PageBlock[]): boolean {
  return blocks.every((b) => b.type === "BUTTON" && !!b.activityRole);
}

/**
 * A group that opens with a picture and has one narrated text or picture (a character's card, say) shows
 * that sound icon in its top-right corner. With several clips, or a first row that is not just a picture,
 * null: each icon stays beside its own block. Activity items always keep theirs beside them.
 */
function cornerIconBlock(blocks: PageBlock[]): string | null {
  const firstRow = groupIntoRows(blocks)[0] ?? [];
  if (firstRow.length !== 1 || firstRow[0].type !== "IMAGE") return null;
  const narrated = blocks.filter(
    (b) =>
      (b.type === "TEXT" || b.type === "IMAGE" || b.type === "TEXT_INPUT") &&
      b.content.audioId,
  );
  const [only] = narrated;
  if (narrated.length !== 1 || only.type === "TEXT_INPUT") return null;
  return "activityId" in only && only.activityId ? null : only.id;
}

/** A group's children in their rows (shared by plain groups and classify categories). */
function GroupRows({ blocks }: { blocks: PageBlock[] }) {
  return (
    <>
      {groupIntoRows(blocks).map((row) => (
        <div key={row[0].id} className={GROUP_ROW_GRID_CLASSES[row.length]}>
          {row.map((child) => (
            <div key={child.id}>
              <BlockView block={child} />
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/** The text shown for each button and text box of the page, by block id (spec 075 target contents). */
function blockLabels(blocks: PageBlock[]): Record<string, string> {
  const out: Record<string, string> = {};
  const visit = (b: PageBlock) => {
    if (b.type === "BUTTON" || b.type === "TEXT_INPUT") {
      out[b.id] = b.content.label;
    } else if (b.type === "GROUP") {
      b.children.forEach(visit);
    }
  };
  blocks.forEach(visit);
  return out;
}

/**
 * The activities of the page that play a clip on a right answer (instant drag-and-drop, and choice
 * activities with `soundOnCorrect`), and the clip URL of every button and picture that has one.
 */
function soundOnRight(blocks: PageBlock[]) {
  const instantIds = new Set<string>();
  const choiceIds = new Set<string>();
  const clips: Record<string, string> = {};
  const visit = (b: PageBlock) => {
    if (b.type === "DRAG_DROP_LINKED" && b.content.instant)
      instantIds.add(b.id);
    else if (b.type === "ACTIVITY" && b.content.soundOnCorrect)
      choiceIds.add(b.id);
    else if (b.type === "GROUP") b.children.forEach(visit);
    else if (b.type === "BUTTON" || b.type === "IMAGE") {
      const clip = audioOf(b.content);
      if (clip) clips[b.id] = clip.url;
    }
  };
  blocks.forEach(visit);
  return { instantIds, choiceIds, clips };
}

/**
 * A page's content blocks as rows. Renders nothing when there are none.
 *
 * `localChecks` (spec 079, the teacher's draft preview): the blocks carry admin content, so every
 * activity is checked in the browser and nothing calls the public check/reveal endpoints (which
 * only know the published version). Fill-in, multi-blank, matching and linked drag-and-drop
 * already check locally when their content carries the key; this adds the button activities.
 */
export function BlockRenderer({
  blocks,
  localChecks = false,
}: {
  blocks: PageBlock[];
  localChecks?: boolean;
}) {
  const labels = useMemo(() => blockLabels(blocks), [blocks]);
  const sounds = useMemo(() => soundOnRight(blocks), [blocks]);
  const anchors = useMemo(() => feedbackAnchors(blocks), [blocks]);
  const positions = useMemo(() => answerPositions(blocks), [blocks]);
  const localActivityCheck = useMemo(() => {
    if (!localChecks) return undefined;
    const contents = new Map(
      blocks.flatMap((b) =>
        b.type === "ACTIVITY" ? [[b.id, b.content] as const] : [],
      ),
    );
    return (activityId: string, answerId: string) => {
      const content = contents.get(activityId);
      return content && "correctButtonId" in content
        ? activityChecker(activityId, content)(answerId)
        : Promise.reject(new Error("Unknown activity"));
    };
  }, [blocks, localChecks]);
  if (blocks.length === 0) return null;
  return (
    <ActivityProvider
      check={localActivityCheck}
      soundIds={sounds.choiceIds}
      clips={sounds.clips}
    >
      <FeedbackAnchors.Provider value={anchors}>
        <AnswerPositions.Provider value={positions}>
          <FillAnswerProvider>
            <MultiBlankProvider>
              <MatchingProvider>
                <LinkedDragDropProvider
                  labels={labels}
                  instantIds={sounds.instantIds}
                  clips={sounds.clips}
                >
                  {/* Inside the drag-and-drop provider: sort items use its DndContext. */}
                  <SortProvider blocks={blocks}>
                    <ClassifyProvider blocks={blocks}>
                      <FindErrorsProvider blocks={blocks}>
                        <div className="mt-4 space-y-4 border-t pt-4">
                          {groupIntoRows(blocks).map((row) => (
                            <div
                              key={row[0].id}
                              className={ROW_GRID_CLASSES[row.length]}
                            >
                              {row.map((block) => (
                                <div key={block.id}>
                                  <BlockView block={block} />
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </FindErrorsProvider>
                    </ClassifyProvider>
                  </SortProvider>
                </LinkedDragDropProvider>
              </MatchingProvider>
            </MultiBlankProvider>
          </FillAnswerProvider>
        </AnswerPositions.Provider>
      </FeedbackAnchors.Provider>
    </ActivityProvider>
  );
}
