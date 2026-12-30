import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import {
  CHAT_ANSWER_MAX_LENGTH,
  CHAT_MAX_ANSWERS,
  CHAT_MESSAGE_MAX_LENGTH,
  CHAT_OPTION_MAX_LENGTH,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AudioAttachmentField } from "./AudioAttachmentField";
import type { ChatMessageDraft } from "./chatMessageDraft";

function Choice({
  name,
  checked,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-sm">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 accent-primary"
      />
      {children}
    </label>
  );
}

interface Props {
  /** Prefix of the field ids and radio names, unique on the page. */
  id: string;
  /** 1-based. */
  number: number;
  total: number;
  value: ChatMessageDraft;
  onChange: (next: Partial<ChatMessageDraft>) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}

/** One message of a chat in its editor (spec 098): a text or a clip, and how the learner answers it. */
export function ChatMessageEditor({
  id,
  number: n,
  total,
  value,
  onChange,
  onMove,
  onRemove,
}: Props) {
  const { t } = useTranslation();
  const setOption = (i: number, text: string) =>
    onChange({ options: value.options.map((o, j) => (j === i ? text : o)) });
  const setAnswer = (i: number, text: string) =>
    onChange({ answers: value.answers.map((a, j) => (j === i ? text : a)) });

  return (
    <li className="space-y-3 rounded-md border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          {t("pageBlocks.chatMessageN", { n })}
        </p>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={n === 1}
            aria-label={t("pageBlocks.chatMoveUp", { n })}
            onClick={() => onMove(-1)}
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={n === total}
            aria-label={t("pageBlocks.chatMoveDown", { n })}
            onClick={() => onMove(1)}
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("pageBlocks.chatRemove", { n })}
            onClick={onRemove}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
        <legend className="sr-only">{t("pageBlocks.chatMessageKind")}</legend>
        <Choice
          name={`${id}-mode`}
          checked={value.mode === "TEXT"}
          onChange={() => onChange({ mode: "TEXT" })}
        >
          {t("pageBlocks.chatKindText")}
        </Choice>
        <Choice
          name={`${id}-mode`}
          checked={value.mode === "AUDIO"}
          onChange={() => onChange({ mode: "AUDIO" })}
        >
          {t("pageBlocks.chatKindAudio")}
        </Choice>
      </fieldset>
      {value.mode === "TEXT" ? (
        <div className="space-y-1">
          <Textarea
            value={value.text}
            rows={2}
            maxLength={CHAT_MESSAGE_MAX_LENGTH}
            aria-label={t("pageBlocks.chatMessageText", { n })}
            onChange={(e) => onChange({ text: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            {t("pageBlocks.characters", {
              count: value.text.length,
              max: CHAT_MESSAGE_MAX_LENGTH,
            })}
          </p>
        </div>
      ) : (
        <AudioAttachmentField
          value={value.audio}
          onChange={(audio) => onChange({ audio })}
          hint={t("pageBlocks.chatAudioHint")}
        />
      )}

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">
          {t("pageBlocks.chatReplyLabel")}
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {(["OPTIONS", "TEXT", "NONE"] as const).map((kind) => (
            <Choice
              key={kind}
              name={`${id}-reply`}
              checked={value.reply === kind}
              onChange={() => onChange({ reply: kind })}
            >
              {t(`pageBlocks.chatReply${kind}`)}
            </Choice>
          ))}
        </div>
        {value.reply === "OPTIONS" && (
          <>
            <p className="text-xs text-muted-foreground">
              {t("pageBlocks.chatOptionsHelp")}
            </p>
            {value.options.map((option, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`${id}-correct`}
                  checked={value.correct === i}
                  onChange={() => onChange({ correct: i })}
                  aria-label={t("pageBlocks.chatOptionCorrect", { n: i + 1 })}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <Input
                  value={option}
                  maxLength={CHAT_OPTION_MAX_LENGTH}
                  aria-label={t("pageBlocks.chatOption", { n: i + 1 })}
                  placeholder={t("pageBlocks.chatOption", { n: i + 1 })}
                  onChange={(e) => setOption(i, e.target.value)}
                />
              </div>
            ))}
          </>
        )}
        {value.reply === "TEXT" && (
          <>
            <p className="text-xs text-muted-foreground">
              {t("pageBlocks.chatAnswersHelp")}
            </p>
            {value.answers.map((answer, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={answer}
                  maxLength={CHAT_ANSWER_MAX_LENGTH}
                  aria-label={t("pageBlocks.fillAnswerAnswerAria", {
                    n: i + 1,
                  })}
                  onChange={(e) => setAnswer(i, e.target.value)}
                />
                {value.answers.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("pageBlocks.fillAnswerRemoveAnswer", {
                      n: i + 1,
                    })}
                    onClick={() =>
                      onChange({
                        answers: value.answers.filter((_, j) => j !== i),
                      })
                    }
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            {value.answers.length < CHAT_MAX_ANSWERS && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onChange({ answers: [...value.answers, ""] })}
              >
                <Plus className="mr-2 h-4 w-4" />
                {t("pageBlocks.fillAnswerAddAnswer")}
              </Button>
            )}
          </>
        )}
      </fieldset>
    </li>
  );
}
