import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { UserRound } from "lucide-react";
import { chatActions } from "@/lib/chatActivity";
import type { ChatPublicContent } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ChatAudio, ChatBubble } from "./ChatBubble";
import { ChatReplyArea } from "./ChatReplyArea";
import { useReportActivityDone } from "./PageCompletionContext";
import { useChat } from "./useChat";

/** Faint travel doodles behind the messages; our own drawing, decoration only. */
const WALLPAPER = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" fill="none" stroke="#8a7a5c" stroke-opacity=".16" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22h20v14H12zM18 22v-4h8v4"/><circle cx="82" cy="24" r="7"/><path d="M82 11v3M82 34v3M69 24h3M92 24h3M73 15l2 2M89 31l2 2M91 15l-2 2M75 31l-2 2"/><path d="M50 56c0 7-7 14-7 14s-7-7-7-14a7 7 0 0 1 14 0z"/><circle cx="43" cy="56" r="2"/><path d="M80 62h16v8a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM96 64h3a3 3 0 0 1 0 6h-3"/><path d="M14 92l22-8-8 22-4-10z"/><path d="M72 104c4-5 8 5 12 0s8 5 12 0"/></svg>',
)}")`;

interface Props {
  activityId: string;
  content: ChatPublicContent;
}

/**
 * A conversation with a contact (spec 098): the learner answers message by message, and only a right reply brings
 * the next ones. Each reply is its own check, so it takes no part in the page's single Comprobar button. The list
 * of messages scrolls inside itself; the page never moves. Shared by the public page and the builder.
 */
export function ChatBlockView({ activityId, content }: Props) {
  const { t } = useTranslation();
  const actions = useMemo(
    () => chatActions(activityId, content),
    [activityId, content],
  );
  const chat = useChat(actions);
  useReportActivityDone(activityId, chat.done);

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLElement>(null);
  const id = `chat-${activityId}`;
  const contact = content.contact ?? "";
  const writing = chat.queue.length > 0;
  // Once the contact has written again, a visible "¡Correcto!" would seem to be about the new message.
  const answered = chat.shown[chat.shown.length - 1]?.from === "me";

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat.shown.length, writing]);

  // The answered controls are gone: take the focus to the list, and then to the next reply. Not on load, and not
  // when the learner is already somewhere else on the page.
  const mounted = useRef(false);
  const step = chat.current?.step;
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const active = document.activeElement;
    if (
      active &&
      active !== document.body &&
      !rootRef.current?.contains(active)
    )
      return;
    (step === undefined ? listRef.current : firstRef.current)?.focus({
      preventScroll: true,
    });
  }, [step]);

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
        aria-label={t("pageBlocks.chatWith", { name: contact })}
        className="overflow-hidden rounded-xl border border-[#d1d7db] bg-[#efeae2] font-[system-ui,'Segoe_UI',Roboto,Helvetica,Arial,sans-serif] text-[#111b21] shadow-md"
      >
        <div className="flex items-center gap-3 bg-[#008069] px-4 py-2 text-white">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dfe5e7] text-[#667781]"
          >
            <UserRound className="h-6 w-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="font-semibold wrap-anywhere">{contact}</p>
            {/* Decoration: the messages themselves are announced. */}
            <p aria-hidden="true" className="mt-0.5 text-xs">
              {t(writing ? "pageBlocks.chatWriting" : "pageBlocks.chatOnline")}
            </p>
          </div>
        </div>
        <div
          ref={listRef}
          role="log"
          aria-label={t("pageBlocks.chatMessages")}
          tabIndex={0}
          style={{ backgroundImage: WALLPAPER }}
          className="max-h-80 min-h-40 overflow-y-auto overscroll-contain px-4 pt-1 pb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {chat.shown.map((entry, i) =>
            entry.from === "me" ? (
              <ChatBubble
                key={`me-${entry.step}`}
                sender={t("pageBlocks.chatYou")}
                mine
                first
              >
                {entry.text}
              </ChatBubble>
            ) : (
              <ChatBubble
                key={entry.message.step}
                sender={contact}
                first={chat.shown[i - 1]?.from !== "contact"}
              >
                {entry.message.audioId ? (
                  <ChatAudio
                    blockId={activityId}
                    message={entry.message}
                    contact={contact}
                  />
                ) : (
                  entry.message.text
                )}
              </ChatBubble>
            ),
          )}
          {writing && (
            <div aria-hidden="true" className="mt-2 flex">
              <span className="flex gap-1 rounded-lg bg-white px-3 py-3 shadow-sm">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#8696a0] motion-reduce:animate-none"
                  />
                ))}
              </span>
            </div>
          )}
        </div>
        {chat.current && (
          <div className="bg-[#f0f2f5] p-2.5">
            <ChatReplyArea chat={chat} id={id} firstRef={firstRef} />
          </div>
        )}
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
              chat.status === "right"
                ? answered
                  ? "text-green-700 dark:text-green-400"
                  : "sr-only"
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
        {chat.done && (
          <>
            <p className="text-muted-foreground">{t("pageBlocks.chatDone")}</p>
            {chat.explanation && <p className="mt-1">{chat.explanation}</p>}
          </>
        )}
      </div>
    </div>
  );
}
