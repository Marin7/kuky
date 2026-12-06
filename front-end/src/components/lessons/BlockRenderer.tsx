import {
  fillAnswerActions,
  groupIntoRows,
  trueFalseChecker,
  dragDropChecker,
  type PageBlock,
} from "@/lib/pageBlocks";
import { GroupBlockFrame } from "./GroupBlockView";
import { ButtonBlockView } from "./ButtonBlockView";
import { ActivityBlockView } from "./ActivityBlockView";
import { ActivityProvider, useActivity } from "./ActivityContext";
import { FillAnswerBlockView } from "./FillAnswerBlockView";
import { DragDropBlockView } from "./DragDropBlockView";
import { TrueFalseBlockView } from "./TrueFalseBlockView";
import { ImageBlockView } from "./ImageBlockView";
import { TextInputBlockView } from "./TextInputBlockView";
import { RichTextDocument } from "./RichTextDocument";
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
  if (block.type === "TEXT") return <RichTextDocument doc={block.content} />;
  if (block.type === "IMAGE") return <ImageBlockView content={block.content} />;
  if (block.type === "BUTTON") {
    return block.activityId ? (
      <LinkedButton activityId={block.activityId} block={block} />
    ) : (
      <ButtonBlockView content={block.content} />
    );
  }
  if (block.type === "TEXT_INPUT") {
    return <TextInputBlockView content={block.content} />;
  }
  if (block.type === "ACTIVITY") {
    return <ActivityBlockView activityId={block.id} content={block.content} />;
  }
  if (block.type === "FILL_ANSWER") {
    // Public content is checked by the server; admin content (builder) is checked locally.
    const actions = fillAnswerActions(block.id, block.content);
    return (
      <FillAnswerBlockView
        content={block.content}
        check={actions.check}
        reveal={actions.reveal}
      />
    );
  }
  if (block.type === "TRUE_FALSE") {
    // Public content is checked by the server; admin content (builder) is checked locally.
    return (
      <TrueFalseBlockView
        content={block.content}
        check={trueFalseChecker(block.id, block.content)}
      />
    );
  }
  if (block.type === "DRAG_DROP") {
    // Public content is checked by the server; admin content (builder) is checked locally.
    return (
      <DragDropBlockView
        content={block.content}
        check={dragDropChecker(block.id, block.content)}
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

/** A page's content blocks as rows. Renders nothing when there are none. */
export function BlockRenderer({ blocks }: { blocks: PageBlock[] }) {
  if (blocks.length === 0) return null;
  return (
    <ActivityProvider>
      <div className="mt-6 space-y-6 border-t pt-6">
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
    </ActivityProvider>
  );
}
