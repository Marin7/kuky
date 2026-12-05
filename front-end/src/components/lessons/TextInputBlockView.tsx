import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TEXT_INPUT_ANSWER_MAX_LENGTH,
  type TextInputBlockContent,
} from "@/lib/pageBlocks";
import { Input } from "@/components/ui/input";

/**
 * A lesson page text box: an optional label above a single-line input visitors can type into.
 * What they type lives in local state only — it is never submitted, saved or checked (no form, so
 * Enter does nothing). Shared by the public page and the builder preview.
 */
export function TextInputBlockView({
  content,
}: {
  content: TextInputBlockContent;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [value, setValue] = useState("");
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
        value={value}
        maxLength={TEXT_INPUT_ANSWER_MAX_LENGTH}
        aria-label={
          label === "" ? t("pageBlocks.textInputAnswerAria") : undefined
        }
        autoComplete="off"
        className="w-full min-w-0"
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  );
}
