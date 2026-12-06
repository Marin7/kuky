import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  TEXT_INPUT_ANSWER_MAX_LENGTH,
  type TextInputBlockContent,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useMultiBlank } from "./MultiBlankContext";

/**
 * A text box linked as a blank of a multi-blank activity: what is typed goes to the page-level state
 * (so the activity block can check every blank together); Enter checks; after a check it shows a
 * right/wrong ring. Locked once the activity is solved. Plain text box look, same as an unlinked one.
 */
export function LinkedBlankBox({
  activityId,
  blockId,
  content,
}: {
  activityId: string;
  blockId: string;
  content: TextInputBlockContent;
}) {
  const { t } = useTranslation();
  const id = useId();
  const blank = useMultiBlank(activityId);
  const label = content.label.trim();
  const result = blank?.results[blockId];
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
        value={blank?.typed[blockId] ?? ""}
        maxLength={TEXT_INPUT_ANSWER_MAX_LENGTH}
        disabled={blank?.done}
        aria-label={
          label === "" ? t("pageBlocks.multiBlankBoxAria") : undefined
        }
        aria-invalid={result === false}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className={cn(
          "w-full min-w-0",
          result === true && "border-green-600 ring-1 ring-green-600",
          result === false && "border-red-600 ring-1 ring-red-600",
        )}
        onChange={(e) => blank?.setTyped(blockId, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void blank?.submit();
          }
        }}
      />
    </div>
  );
}
