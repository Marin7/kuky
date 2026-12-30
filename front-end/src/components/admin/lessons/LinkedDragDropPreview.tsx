import type {
  ButtonBlockContent,
  LinkedDragDropContent,
  TextInputBlockContent,
} from "@/lib/pageBlocks";
import { audioOf } from "@/lib/lessonAudio";
import { LinkedDragDropBlockView } from "@/components/lessons/LinkedDragDropBlockView";
import { LinkedDragDropProvider } from "@/components/lessons/LinkedDragDropContext";
import { LinkedItemButton } from "@/components/lessons/LinkedItemButton";
import { LinkedTargetBox } from "@/components/lessons/LinkedTargetBox";

interface Props {
  activityId: string;
  content: LinkedDragDropContent;
  /** The linked buttons and text boxes that still exist, in order. */
  items: { id: string; content: ButtonBlockContent }[];
  targets: { id: string; content: TextInputBlockContent }[];
}

/**
 * Try-it preview of a linked drag-and-drop activity in the builder: the linked buttons and text
 * boxes gathered in one compact panel, with its own drag context (kept apart from the builder's
 * block-arrangement one) and a local check against the teacher's own data.
 */
export function LinkedDragDropPreview({
  activityId,
  content,
  items,
  targets,
}: Props) {
  const labels: Record<string, string> = {};
  const clips: Record<string, string> = {};
  items.forEach((i) => {
    labels[i.id] = i.content.label;
    const clip = audioOf(i.content);
    if (clip) clips[i.id] = clip.url;
  });
  targets.forEach((t) => (labels[t.id] = t.content.label));
  const existing = new Set(targets.map((t) => t.id));
  const local: LinkedDragDropContent = {
    ...content,
    targets: content.targets.filter((t) => existing.has(t.id)),
    targetIds: targets.map((t) => t.id),
  };
  return (
    <LinkedDragDropProvider
      labels={labels}
      clips={clips}
      instantIds={new Set(content.instant ? [activityId] : [])}
    >
      <div className="space-y-2">
        <LinkedDragDropBlockView activityId={activityId} content={local} />
        <div className="flex flex-wrap items-center justify-center gap-3">
          {items.map((i) => (
            <LinkedItemButton
              key={i.id}
              activityId={activityId}
              blockId={i.id}
              content={i.content}
            />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {targets.map((tg) => (
            <LinkedTargetBox
              key={tg.id}
              activityId={activityId}
              blockId={tg.id}
              content={tg.content}
            />
          ))}
        </div>
      </div>
    </LinkedDragDropProvider>
  );
}
