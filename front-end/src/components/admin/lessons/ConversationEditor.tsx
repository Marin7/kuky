import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import {
  CHAT_EXPLANATION_MAX_LENGTH,
  CHAT_MAX_MESSAGES,
  CHAT_PROMPT_MAX_LENGTH,
  type ChatMessage,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChatMessageEditor } from "./ChatMessageEditor";
import {
  chatDraft,
  chatMessageOf,
  hasEqualOptions,
  type ChatMessageDraft,
} from "./chatMessageDraft";

export interface ConversationValue {
  prompt: string;
  explanation: string;
  messages: ChatMessage[];
}

/** What the editor of a chat and the one of a scene are given alike. */
export interface ConversationEditorProps<T extends ConversationValue> {
  activityId: string;
  initial: T;
  saving: boolean;
  error: string | null;
  onSave: (value: T) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

interface Props extends ConversationEditorProps<ConversationValue> {
  /** The field that says who speaks, and whether it was changed. */
  speaker: ReactNode;
  speakerDirty: boolean;
}

/**
 * Edits a conversation, a chat (spec 098) or a scene (spec 099): instruction, who speaks, the messages in order and
 * the final explanation. An unfinished conversation can be saved; the card says what is missing.
 */
export function ConversationEditor({
  activityId,
  initial,
  speaker,
  speakerDirty,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(initial.prompt);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [drafts, setDrafts] = useState(() =>
    initial.messages.map((m, i) => chatDraft(i, m)),
  );
  const [nextKey, setNextKey] = useState(initial.messages.length);
  const [equalIn, setEqualIn] = useState<number | null>(null);

  const messages = drafts.map(chatMessageOf);
  const dirty =
    prompt !== initial.prompt ||
    explanation !== initial.explanation ||
    speakerDirty ||
    JSON.stringify(messages) !==
      JSON.stringify(
        initial.messages.map((m, i) => chatMessageOf(chatDraft(i, m))),
      );
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const change = (key: number, next: Partial<ChatMessageDraft>) => {
    setEqualIn(null);
    setDrafts((l) => l.map((d) => (d.key === key ? { ...d, ...next } : d)));
  };
  const move = (i: number, delta: -1 | 1) => {
    setEqualIn(null);
    setDrafts((l) => {
      const out = [...l];
      [out[i], out[i + delta]] = [out[i + delta], out[i]];
      return out;
    });
  };
  const save = () => {
    const equal = messages.findIndex(hasEqualOptions);
    setEqualIn(equal < 0 ? null : equal + 1);
    if (equal < 0) onSave({ prompt, explanation, messages });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="chat-prompt">{t("pageBlocks.chatPromptLabel")}</Label>
        <Textarea
          id="chat-prompt"
          value={prompt}
          rows={2}
          maxLength={CHAT_PROMPT_MAX_LENGTH}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: prompt.length,
            max: CHAT_PROMPT_MAX_LENGTH,
          })}
        </p>
      </div>
      {speaker}

      <div className="space-y-2">
        <p className="text-sm font-medium">
          {t("pageBlocks.chatMessagesTitle", {
            count: drafts.length,
            max: CHAT_MAX_MESSAGES,
          })}
        </p>
        <ol className="space-y-3">
          {drafts.map((d, i) => (
            <ChatMessageEditor
              key={d.key}
              id={`chat-${activityId}-${d.key}`}
              number={i + 1}
              total={drafts.length}
              value={d}
              onChange={(next) => change(d.key, next)}
              onMove={(delta) => move(i, delta)}
              onRemove={() => {
                setEqualIn(null);
                setDrafts((l) => l.filter((x) => x.key !== d.key));
              }}
            />
          ))}
        </ol>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={drafts.length >= CHAT_MAX_MESSAGES}
          onClick={() => {
            setDrafts((l) => [...l, chatDraft(nextKey)]);
            setNextKey((k) => k + 1);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          {t("pageBlocks.chatAddMessage")}
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="chat-explanation">
          {t("pageBlocks.chatExplanationLabel")}
        </Label>
        <Textarea
          id="chat-explanation"
          value={explanation}
          rows={2}
          maxLength={CHAT_EXPLANATION_MAX_LENGTH}
          onChange={(e) => setExplanation(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.chatExplanationHelp")}{" "}
          {t("pageBlocks.characters", {
            count: explanation.length,
            max: CHAT_EXPLANATION_MAX_LENGTH,
          })}
        </p>
      </div>

      {(equalIn !== null || error) && (
        <p role="alert" className="text-sm text-destructive">
          {equalIn !== null
            ? t("pageBlocks.chatEqualOptions", { n: equalIn })
            : error}
        </p>
      )}
      <div className="flex gap-2">
        <Button disabled={saving} onClick={save}>
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
      </div>
    </div>
  );
}
