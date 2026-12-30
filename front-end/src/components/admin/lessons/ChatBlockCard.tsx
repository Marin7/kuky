import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { chatProblems, sceneProblems } from "@/lib/chatActivity";
import {
  CHAT_MAX_MESSAGES,
  type ChatContent,
  type ChatMessage,
  type SceneContent,
} from "@/lib/pageBlocks";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";
import { cn } from "@/lib/utils";
import { AudioClipPlayButton } from "./AudioClipPlayButton";

interface Props {
  content: ChatContent | SceneContent;
  /** The editor, shown instead of the read-only conversation while editing. */
  details?: ReactNode;
  /** A live preview, shown once the conversation is playable. */
  preview?: ReactNode;
}

function Replies({ reply }: { reply: ChatMessage["reply"] }) {
  const { t } = useTranslation();
  if (!reply) return null;
  const items =
    reply.kind === "OPTIONS"
      ? reply.options.map((text, i) => ({ text, right: i === reply.correct }))
      : reply.answers.map((text) => ({ text, right: true }));
  return (
    <ul className="flex flex-wrap justify-end gap-2">
      {items.map((item, i) => (
        <li
          key={i}
          className={cn(
            "flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs wrap-anywhere",
            item.right && "border-green-500 font-medium",
          )}
        >
          {item.right && (
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-green-700 dark:text-green-400"
              aria-label={t("pageBlocks.activityCorrectTag")}
            />
          )}
          {item.text || "—"}
        </li>
      ))}
    </ul>
  );
}

/**
 * The builder's view of a chat (spec 098) or a scene (spec 099): the conversation in short with its right replies, what is still missing
 * before learners can see it, and a try-it preview.
 */
export function ChatBlockCard({ content, details, preview }: Props) {
  const { t } = useTranslation();
  const scene = "character" in content;
  const problems = scene ? sceneProblems(content) : chatProblems(content);
  const speaker = scene ? content.character : content.contact;
  const { prompt, explanation, messages } = content;
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t(scene ? "pageBlocks.sceneLabel" : "pageBlocks.chatLabel", {
          count: messages.length,
          max: CHAT_MAX_MESSAGES,
        })}
      </p>
      {problems.length > 0 ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <div>
            {t("pageBlocks.findErrorsHidden")}
            <ul className="list-disc pl-5">
              {problems.map((p) => (
                <li key={`${p.code}-${p.message}`}>
                  {t(`pageBlocks.chatProblem.${p.code}`, { n: p.message + 1 })}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.findErrorsReady")}
        </p>
      )}
      {details ?? (
        <div className="space-y-2">
          {prompt && <p className="font-medium">{prompt}</p>}
          {speaker && <p className="text-sm font-semibold">{speaker}</p>}
          {messages.length > 0 && (
            <ol className="space-y-2">
              {messages.map((m, i) => (
                <li key={i} className="space-y-1.5 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {i + 1}.
                    </span>
                    {m.audioId ? (
                      <>
                        <AudioClipPlayButton
                          audioId={m.audioId}
                          version={m.audioVersion ?? 1}
                          name={t("pageBlocks.chatMessageN", { n: i + 1 })}
                        />
                        {t("pageBlocks.chatKindAudio")}
                      </>
                    ) : (
                      <span className="rounded-md border bg-background px-2 py-1 wrap-anywhere">
                        {m.text || "—"}
                      </span>
                    )}
                  </div>
                  <Replies reply={m.reply} />
                </li>
              ))}
            </ol>
          )}
          {explanation && (
            <p className="text-sm text-muted-foreground">
              {t("pageBlocks.activityExplanationShort")}: {explanation}
            </p>
          )}
        </div>
      )}
      {preview && problems.length === 0 && (
        <details className="rounded-md border bg-card px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">
            {t("pageBlocks.findErrorsTry")}
          </summary>
          {preview}
        </details>
      )}
    </GroupBlockFrame>
  );
}
