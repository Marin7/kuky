import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { SendHorizontal, X } from "lucide-react";
import { CHAT_WRONG_TRIES_TO_REVEAL } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { useChat } from "./useChat";

/** A chat has its own fixed colours; a scene (spec 099) takes the site's. */
const LOOKS = {
  chat: {
    hint: "text-[#54656f]",
    option: "border-transparent bg-white text-[#008069]",
    optionHover: "hover:bg-[#e7f8f2]",
    wrong: "border-red-300 bg-red-50 text-red-800",
    input: "border-transparent bg-white",
    send: "bg-[#008069] text-white hover:bg-[#006e5a]",
    reveal:
      "border-transparent bg-white text-[#008069] hover:bg-[#e7f8f2] hover:text-[#008069]",
  },
  scene: {
    hint: "text-muted-foreground",
    option: "border-input bg-background text-foreground",
    optionHover: "hover:bg-accent hover:text-accent-foreground",
    wrong:
      "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200",
    input: "bg-background",
    send: "",
    reveal: "",
  },
};

interface Props {
  chat: ReturnType<typeof useChat>;
  /** Prefix of the ids used here; the feedback's id is `<id>-feedback`. */
  id: string;
  /** The first control, which gets the focus when the conversation moves on. */
  firstRef: RefObject<HTMLElement | null>;
  look?: keyof typeof LOOKS;
}

/**
 * Where the learner answers the last message of a chat (spec 098) or a scene (spec 099): three replies to pick from, or a text to write. While a
 * reply is checked nothing is `disabled`, only inert, so the keyboard focus is never lost.
 */
export function ChatReplyArea({ chat, id, firstRef, look = "chat" }: Props) {
  const { t } = useTranslation();
  const colors = LOOKS[look];
  const reply = chat.current?.reply;
  if (!reply) return null;
  const checking = chat.status === "checking";

  if (reply.kind === "OPTIONS") {
    return (
      <div role="group" aria-label={t("pageBlocks.chatChoose")}>
        <p
          aria-hidden="true"
          className={cn("mb-1.5 px-1 text-xs", colors.hint)}
        >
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
                onClick={(e) => {
                  // In a scene the replies appear where Continuar was: the second click of a double click is not one.
                  if (look === "scene" && e.detail > 1) return;
                  chat.choose(i);
                }}
                className={cn(
                  "flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border px-4 py-2 text-center text-[15px] font-medium shadow-sm transition-colors wrap-anywhere focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  wrong
                    ? cn("cursor-not-allowed", colors.wrong)
                    : checking
                      ? cn("cursor-wait opacity-60", colors.option)
                      : cn("cursor-pointer", colors.option, colors.optionHover),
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
          className={cn("h-11 min-w-0 flex-1 rounded-full px-4", colors.input)}
        />
        <Button
          type="submit"
          size="icon"
          aria-label={t("pageBlocks.chatSend")}
          aria-disabled={checking || chat.typed.trim() === ""}
          className={cn(
            "h-11 w-11 shrink-0 rounded-full aria-disabled:opacity-50",
            colors.send,
          )}
        >
          <SendHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>
      {chat.wrongTries >= CHAT_WRONG_TRIES_TO_REVEAL && (
        <div className="text-center">
          <Button
            type="button"
            variant="outline"
            className={colors.reveal}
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
