import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { SendHorizontal, X } from "lucide-react";
import { CHAT_WRONG_TRIES_TO_REVEAL } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { useChat } from "./useChat";

interface Props {
  chat: ReturnType<typeof useChat>;
  /** Prefix of the ids used here; the feedback's id is `<id>-feedback`. */
  id: string;
  /** The first control, which gets the focus when the conversation moves on. */
  firstRef: RefObject<HTMLElement | null>;
}

/**
 * Where the learner answers the last message (spec 098): three replies to pick from, or a text to write. While a
 * reply is checked nothing is `disabled`, only inert, so the keyboard focus is never lost.
 */
export function ChatReplyArea({ chat, id, firstRef }: Props) {
  const { t } = useTranslation();
  const reply = chat.current?.reply;
  if (!reply) return null;
  const checking = chat.status === "checking";

  if (reply.kind === "OPTIONS") {
    return (
      <div role="group" aria-label={t("pageBlocks.chatChoose")}>
        <p aria-hidden="true" className="mb-1.5 px-1 text-xs text-[#54656f]">
          {t("pageBlocks.chatChoose")}
        </p>
        <div className="flex flex-col gap-1.5">
          {reply.options.map((option, i) => {
            const wrong = chat.wrongOptions.includes(i);
            return (
              <button
                key={i}
                ref={
                  i === 0 ? (firstRef as RefObject<HTMLButtonElement>) : null
                }
                type="button"
                aria-disabled={wrong || checking}
                onClick={() => chat.choose(i)}
                className={cn(
                  "flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border px-4 py-2 text-center text-[15px] font-medium shadow-sm transition-colors wrap-anywhere focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  wrong
                    ? "cursor-not-allowed border-red-300 bg-red-50 text-red-800"
                    : checking
                      ? "cursor-wait border-transparent bg-white text-[#008069] opacity-60"
                      : "cursor-pointer border-transparent bg-white text-[#008069] hover:bg-[#e7f8f2]",
                )}
              >
                <span>{option}</span>
                {wrong && (
                  <span className="flex shrink-0 items-center gap-1 text-xs">
                    <X className="h-4 w-4" aria-hidden="true" />
                    {t("pageBlocks.chatWrongTag")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          chat.sendTyped();
        }}
      >
        {/* No help from the phone: it could change a right reply, or give it away. */}
        <Input
          ref={firstRef as RefObject<HTMLInputElement>}
          value={chat.typed}
          readOnly={checking}
          maxLength={500}
          aria-label={t("pageBlocks.chatWrite")}
          placeholder={t("pageBlocks.chatWrite")}
          aria-invalid={chat.status === "wrong"}
          aria-describedby={`${id}-feedback`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(e) => chat.setTyped(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-full border-transparent bg-white px-4"
        />
        <Button
          type="submit"
          size="icon"
          aria-label={t("pageBlocks.chatSend")}
          aria-disabled={checking || chat.typed.trim() === ""}
          className="h-11 w-11 shrink-0 rounded-full bg-[#008069] text-white hover:bg-[#006e5a] aria-disabled:opacity-50"
        >
          <SendHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
      {chat.wrongTries >= CHAT_WRONG_TRIES_TO_REVEAL && (
        <div className="text-center">
          <Button
            type="button"
            variant="outline"
            className="border-transparent bg-white text-[#008069] hover:bg-[#e7f8f2] hover:text-[#008069]"
            aria-disabled={checking}
            onClick={chat.reveal}
          >
            {t("pageBlocks.fillAnswerReveal")}
          </Button>
        </div>
      )}
    </div>
  );
}
