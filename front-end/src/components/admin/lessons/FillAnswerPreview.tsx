import {
  fillAnswerActions,
  type FillAnswerContent,
  type TextInputBlockContent,
} from "@/lib/pageBlocks";
import { FillAnswerBlockView } from "@/components/lessons/FillAnswerBlockView";
import { FillAnswerProvider } from "@/components/lessons/FillAnswerContext";
import { LinkedAnswerBox } from "@/components/lessons/LinkedAnswerBox";

/**
 * Try-it preview of a fill-in activity in the builder: its linked text box and the activity block
 * gathered in one panel, with their own state and a local check against the teacher's own answers.
 */
export function FillAnswerPreview({
  activityId,
  content,
  input,
}: {
  activityId: string;
  content: FillAnswerContent;
  input: TextInputBlockContent;
}) {
  const actions = fillAnswerActions(activityId, content);
  return (
    <FillAnswerProvider>
      <div className="space-y-2">
        <LinkedAnswerBox activityId={activityId} content={input} />
        <FillAnswerBlockView
          activityId={activityId}
          content={content}
          check={actions.check}
          reveal={actions.reveal}
        />
      </div>
    </FillAnswerProvider>
  );
}
