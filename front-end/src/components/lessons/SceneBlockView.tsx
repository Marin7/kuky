import {
  useEffect,
  useMemo,
  useRef,
  type MouseEvent,
  type RefObject,
} from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { chatActions } from "@/lib/chatActivity";
import type { ScenePublicContent } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChatReplyArea } from "./ChatReplyArea";
import { useBlockAudio, usePageAudio } from "./PageAudioContext";
import { useReportActivityDone } from "./PageCompletionContext";
import { SceneAudio, SceneBubble, SceneReply } from "./SceneBubble";
import { SceneCharacter } from "./SceneCharacter";
import { useChat } from "./useChat";

interface Props {
  activityId: string;
  content: ScenePublicContent;
}

/**
 * A face-to-face conversation with Paula, Martin or Chica (spec 099). It is played like a chat, but only the current
 * exchange is on screen and nothing moves on by itself: the learner replies or presses Continuar. The whole
 * conversation can be read, and heard, at the end. Shared by the public page and the builder.
 */
export function SceneBlockView({ activityId, content }: Props) {
  const { t } = useTranslation();
  const actions = useMemo(
    () => chatActions(activityId, content),
    [activityId, content],
  );
  const chat = useChat(actions, { paced: true });
  useReportActivityDone(activityId, chat.done);

  const { character } = content;
  const id = `scene-${activityId}`;
  const speakers = chat.shown.map((e) => e.from);
  const lineAt = speakers.lastIndexOf("contact");
  const replyAt = speakers.lastIndexOf("me");
  const lineEntry = chat.shown[lineAt];
  const replyEntry = chat.shown[replyAt];
  const line = lineEntry?.from === "contact" ? lineEntry.message : undefined;
  const reply = replyEntry?.from === "me" ? replyEntry : undefined;
  const speaking = useBlockAudio(
    line && `${activityId}:${line.step}`,
    line,
  ).playing;

  const rootRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLElement>(null);

  // A line that goes away goes silent; a clip of another block plays on.
  const pageAudio = usePageAudio();
  const audioRef = useRef(pageAudio);
  audioRef.current = pageAudio;
  // The used control is gone: take the focus to the next one, or to the conversation at the end. Not on load, and
  // not when the learner is already somewhere else on the page.
  const mounted = useRef(false);
  const step = line?.step;
  const { done } = chat;
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (audioRef.current?.playingKey?.startsWith(`${activityId}:`))
      audioRef.current.stop();
    const active = document.activeElement;
    if (
      active &&
      active !== document.body &&
      !rootRef.current?.contains(active)
    )
      return;
    (done ? endRef.current : nextRef.current)?.focus({ preventScroll: true });
  }, [step, done, activityId]);

  const message = {
    idle: "",
    checking: t("pageBlocks.activityChecking"),
    wrong: t("pageBlocks.activityIncorrect"),
    right: t("pageBlocks.activityCorrect"),
    revealed: "",
    failed: t("pageBlocks.activityCheckFailed"),
    stale: t("pagePublish.activityChanged"),
  }[chat.status];

  return (
    <div ref={rootRef} className="mx-auto my-6 w-full max-w-md space-y-3">
      {content.prompt.trim() !== "" && (
        <p className="font-medium">{content.prompt}</p>
      )}
      <section
        aria-label={t("pageBlocks.chatWith", { name: character })}
        className="overflow-hidden rounded-xl border bg-card shadow-md"
      >
        {/* Light in both themes: the drawings are made for it. */}
        <div className="flex flex-col items-center bg-[#dcebf5] px-4 pt-4">
          {reply && replyAt < lineAt && (
            <div className="mb-3 w-full">
              <SceneReply text={reply.text} right={reply.right} />
            </div>
          )}
          <div className="flex min-h-20 w-full flex-col items-center justify-end">
            {line && (
              <SceneBubble
                blockId={activityId}
                speaker={character}
                line={line}
              />
            )}
          </div>
          <SceneCharacter
            name={character}
            speaking={speaking}
            className="mt-4 h-44"
          />
        </div>
        <p className="border-t bg-card px-3 py-1.5 text-center text-sm font-semibold">
          {character}
        </p>
        <div className="border-t bg-muted/40 p-3 empty:hidden">
          {/* The last thing said is the learner's: it comes after the line, not before it. */}
          {reply && replyAt > lineAt && (
            <div className="mb-3">
              <SceneReply text={reply.text} right={reply.right} />
            </div>
          )}
          {chat.current && (
            <ChatReplyArea
              chat={chat}
              id={id}
              firstRef={nextRef}
              look="scene"
            />
          )}
          {chat.queue.length > 0 && (
            <div className="flex justify-center">
              <Button
                ref={nextRef as RefObject<HTMLButtonElement>}
                type="button"
                className="h-11"
                onClick={(e: MouseEvent) => {
                  // The second click of a double click would skip a line.
                  if (e.detail <= 1) chat.goOn();
                }}
              >
                {t("pageBlocks.sceneContinue")}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          )}
          {done && (
            <div
              ref={endRef}
              role="group"
              aria-label={t("pageBlocks.sceneConversation")}
              tabIndex={0}
              className="max-h-56 overflow-y-auto overscroll-contain rounded-md bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <p aria-hidden="true" className="mb-2 font-semibold">
                {t("pageBlocks.sceneConversation")}
              </p>
              <ol className="space-y-2">
                {chat.shown.map((entry) =>
                  entry.from === "me" ? (
                    <li key={`me-${entry.step}`} className="wrap-anywhere">
                      <strong>{t("pageBlocks.chatYou")}:</strong> {entry.text}
                    </li>
                  ) : (
                    <li
                      key={entry.message.step}
                      className={cn(
                        "wrap-anywhere",
                        entry.message.audioId && "flex items-center gap-2",
                      )}
                    >
                      <strong>{character}:</strong>{" "}
                      {entry.message.audioId ? (
                        <SceneAudio
                          blockId={activityId}
                          speaker={character}
                          line={entry.message}
                        />
                      ) : (
                        entry.message.text
                      )}
                    </li>
                  ),
                )}
              </ol>
            </div>
          )}
        </div>
      </section>
      <div
        id={`${id}-feedback`}
        aria-live="polite"
        className="min-h-5 text-center text-sm"
      >
        {message !== "" && (
          <p
            className={cn(
              "font-medium",
              // Seen as a tick on the reply: here it would seem to be about the next line, already on screen.
              chat.status === "right"
                ? "sr-only"
                : chat.status === "wrong"
                  ? "text-red-700 dark:text-red-400"
                  : chat.status === "checking"
                    ? "text-muted-foreground"
                    : "text-destructive",
            )}
          >
            {message}
          </p>
        )}
        {done && (
          <>
            <p className="text-muted-foreground">{t("pageBlocks.chatDone")}</p>
            {chat.explanation && <p className="mt-1">{chat.explanation}</p>}
          </>
        )}
      </div>
    </div>
  );
}
