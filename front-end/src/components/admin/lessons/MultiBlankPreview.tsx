import {
  multiBlankCheck,
  type MultiBlankContent,
  type TextInputBlockContent,
} from "@/lib/pageBlocks";
import { MultiBlankBlockView } from "@/components/lessons/MultiBlankBlockView";
import { MultiBlankProvider } from "@/components/lessons/MultiBlankContext";
import { LinkedBlankBox } from "@/components/lessons/LinkedBlankBox";

/**
 * Try-it preview of a multi-blank activity in the builder: its linked text boxes and the activity
 * block gathered in one panel, with their own state and a local check against the teacher's answers.
 * Blanks whose box no longer exists are left out, as for visitors.
 */
export function MultiBlankPreview({
  activityId,
  content,
  inputs,
}: {
  activityId: string;
  content: MultiBlankContent;
  inputs: Map<string, TextInputBlockContent>;
}) {
  const blanks = content.blanks.filter((b) => inputs.has(b.inputId));
  const local = { ...content, blanks };
  return (
    <MultiBlankProvider>
      <div className="space-y-2">
        {blanks.map((b) => (
          <LinkedBlankBox
            key={b.inputId}
            activityId={activityId}
            blockId={b.inputId}
            content={inputs.get(b.inputId)!}
          />
        ))}
        <MultiBlankBlockView
          activityId={activityId}
          content={local}
          check={multiBlankCheck(activityId, local)}
        />
      </div>
    </MultiBlankProvider>
  );
}
