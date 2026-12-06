import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  TEXT_INPUT_ANSWER_MAX_LENGTH,
  type TextInputBlockContent,
} from "@/lib/pageBlocks";
import { Input } from "@/components/ui/input";
import { useFillAnswer } from "./FillAnswerContext";

/**
 * A text box linked as the answer box of a fill-in activity (spec 076): what is typed goes to the
 * page-level state (so the activity block can check it); Enter checks it. Locked once the activity
 * is solved or revealed. Plain text box look, same as an unlinked one.
 */
export function LinkedAnswerBox({
  activityId,
  content,
}: {
  activityId: string;
  content: TextInputBlockContent;
}) {
  const { t } = useTranslation();
  const id = useId();
  const fill = useFillAnswer(activityId);
  const label = content.label.trim();
  return (
    <div className="my-6 space-y-1.5">
      {label !== "" && (
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
      )}
      <Input
        id={id}
        type="text"
        value={fill?.typed ?? ""}
        maxLength={TEXT_INPUT_ANSWER_MAX_LENGTH}
        disabled={fill?.done}
        aria-label={
          label === "" ? t("pageBlocks.fillAnswerBoxAria") : undefined
        }
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="w-full min-w-0"
        onChange={(e) => fill?.setTyped(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void fill?.submit();
          }
        }}
      />
    </div>
  );
}
