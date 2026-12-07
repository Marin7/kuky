import { useMemo } from "react";
import {
  activityChecker,
  fillAnswerActions,
  matchingActions,
  multiBlankCheck,
  groupIntoRows,
  type PageBlock,
} from "@/lib/pageBlocks";
import { GroupBlockFrame } from "./GroupBlockView";
import { ButtonBlockView } from "./ButtonBlockView";
import { ActivityBlockView } from "./ActivityBlockView";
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
import { FlipCardBlockView } from "./FlipCardBlockView";
import { TextInputBlockView } from "./TextInputBlockView";
import { TranslatedRichText } from "./TranslatedText";
import { ROW_GRID_CLASSES } from "./rowGrid";

/**
 * A button linked as an answer of an activity (spec 074): clicking it checks it; the result shows
 * on the button and the feedback in the activity block. Inert when no ActivityProvider is around.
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
  return (
    <ButtonBlockView
      blockId={block.id}
      content={block.content}
      disabled={activity?.locked}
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
}

/** The view of one block, shared by the public page and the builder preview. */
export function BlockView({ block }: { block: PageBlock }) {
  // Linked drag-and-drop pieces are interactive only inside the page-level provider (spec 075).
  const linked = useLinkedDragDropContext();
  // A fill-in activity's answer box is interactive only inside the page-level provider (spec 076).
  const fill = useHasFillAnswerProvider();
  // A multi-blank activity's blanks are interactive only inside the page-level provider.
  const multi = useHasMultiBlankProvider();
  // Matching items (spec 077) are interactive only inside the page-level provider.
  const matching = useHasMatchingProvider();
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
  if (block.type === "TEXT")
    return (
      <TranslatedRichText
        translations={block.translations}
        doc={block.content}
      />
    );
  if (block.type === "IMAGE") return <ImageBlockView content={block.content} />;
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
    return block.activityId && !block.activityRole ? (
      <LinkedButton activityId={block.activityId} block={block} />
    ) : (
      <ButtonBlockView blockId={block.id} content={block.content} />
    );
  }
  if (block.type === "TEXT_INPUT") {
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
        <LinkedAnswerBox
          activityId={block.activityId}
          content={block.content}
        />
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
  if (block.type === "FLIP_CARD") {
    return (
      <FlipCardBlockView
        id={block.id}
        content={block.content}
        translations={block.translations}
      />
    );
  }
  if (block.type === "ACTIVITY") {
    return (
      <ActivityBlockView
        activityId={block.id}
        content={block.content}
        translations={block.translations}
      />
    );
  }
  if (block.type === "FILL_ANSWER") {
    // Public content is checked by the server; admin content (builder) is checked locally.
    const actions = fillAnswerActions(block.id, block.content);
    return (
      <FillAnswerBlockView
        activityId={block.id}
        content={block.content}
        translations={block.translations}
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
        translations={block.translations}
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
        translations={block.translations}
        check={actions.check}
        reveal={actions.reveal}
      />
    );
  }
  if (block.type === "DRAG_DROP_LINKED") {
    return (
      <LinkedDragDropBlockView
        activityId={block.id}
        content={block.content}
        translations={block.translations}
      />
    );
  }
  if (block.type === "GROUP") {
    // An empty group shows nothing to visitors (no empty frame).
    if (block.children.length === 0) return null;
    return (
      <GroupBlockFrame>
        {groupIntoRows(block.children).map((row) => (
          <div key={row[0].id} className={ROW_GRID_CLASSES[row.length]}>
            {row.map((child) => (
              <div key={child.id}>
                <BlockView block={child} />
              </div>
            ))}
          </div>
        ))}
      </GroupBlockFrame>
    );
  }
  return null;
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
  const localActivityCheck = useMemo(() => {
    if (!localChecks) return undefined;
    const contents = new Map(
      blocks.flatMap((b) =>
        b.type === "ACTIVITY" ? [[b.id, b.content] as const] : [],
      ),
    );
    return (activityId: string, buttonId: string) => {
      const content = contents.get(activityId);
      return content && "correctButtonId" in content
        ? activityChecker(activityId, content)(buttonId)
        : Promise.reject(new Error("Unknown activity"));
    };
  }, [blocks, localChecks]);
  if (blocks.length === 0) return null;
  return (
    <ActivityProvider check={localActivityCheck}>
      <FillAnswerProvider>
        <MultiBlankProvider>
          <MatchingProvider>
            <LinkedDragDropProvider labels={labels}>
              <div className="mt-4 space-y-4 border-t pt-4">
                {groupIntoRows(blocks).map((row) => (
                  <div key={row[0].id} className={ROW_GRID_CLASSES[row.length]}>
                    {row.map((block) => (
                      <div key={block.id}>
                        <BlockView block={block} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </LinkedDragDropProvider>
          </MatchingProvider>
        </MultiBlankProvider>
      </FillAnswerProvider>
    </ActivityProvider>
  );
}
