import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  CheckCheck,
  Mic,
  Play,
  Square,
  UserRound,
  VolumeX,
} from "lucide-react";
import type { ChatPublicMessage } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { useBlockAudio } from "./PageAudioContext";

/** One message of a chat (spec 098): the contact's on the left, the learner's on the right. */
export function ChatBubble({
  sender,
  mine = false,
  first = false,
  children,
}: {
  /** Read out before the message; on screen the side and colour say it. */
  sender: string;
  mine?: boolean;
  /** First of several in a row from the same person: it carries the tail. */
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex",
        mine ? "justify-end" : "justify-start",
        first ? "mt-2.5" : "mt-1",
      )}
    >
      <div
        className={cn(
          "relative max-w-[85%] rounded-lg px-2.5 py-1.5 text-left text-[15px] leading-snug wrap-anywhere shadow-sm",
          mine ? "bg-[#d9fdd3]" : "bg-white",
          first && (mine ? "rounded-tr-none" : "rounded-tl-none"),
        )}
      >
        {first && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-0 h-3 w-2",
              mine
                ? "-right-2 bg-[#d9fdd3] [clip-path:polygon(0_0,100%_0,0_100%)]"
                : "-left-2 bg-white [clip-path:polygon(0_0,100%_0,100%_100%)]",
            )}
          />
        )}
        <span className="sr-only">{sender}: </span>
        {children}
        {mine && (
          <CheckCheck
            aria-hidden="true"
            className="ml-2 inline-block h-4 w-4 align-text-bottom text-[#2a94c9]"
          />
        )}
      </div>
    </div>
  );
}

/** Heights of the drawn sound wave; decoration only. */
const WAVE = [8, 14, 10, 18, 12, 20, 9, 16, 11, 19, 13, 8, 15, 10];

/**
 * An audio message: play, or stop while it plays. Named after the contact and never after the clip, whose
 * library name could give the reply away. It keeps working once the message is answered.
 */
export function ChatAudio({
  blockId,
  message,
  contact,
}: {
  blockId: string;
  message: ChatPublicMessage;
  contact: string;
}) {
  const { t } = useTranslation();
  const audio = useBlockAudio(`${blockId}:${message.step}`, message);
  const item = t("pageBlocks.chatAudioFrom", { name: contact });
  const Icon = audio.failed ? VolumeX : audio.playing ? Square : Play;
  return (
    <span className="flex items-center gap-1.5 py-0.5">
      <button
        type="button"
        aria-label={t(
          audio.playing
            ? "lessonView.audio.stopItem"
            : "lessonView.audio.playItem",
          { item },
        )}
        onClick={audio.toggle}
        className={cn(
          "inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          audio.failed ? "text-destructive" : "text-[#54656f] hover:bg-black/5",
        )}
      >
        <Icon className="h-6 w-6 fill-current" aria-hidden="true" />
      </button>
      {audio.failed ? (
        <span role="status" className="text-xs text-destructive">
          {t("lessonView.audio.failed")}
        </span>
      ) : (
        <span aria-hidden="true" className="flex items-center gap-0.5">
          {WAVE.map((height, i) => (
            <span
              key={i}
              style={{ height }}
              className={cn(
                "w-0.5 rounded-full",
                audio.playing
                  ? "animate-pulse bg-[#00a884] motion-reduce:animate-none"
                  : "bg-[#8696a0]",
              )}
            />
          ))}
        </span>
      )}
      <span
        aria-hidden="true"
        className="relative ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dfe5e7] text-[#667781]"
      >
        <UserRound className="h-6 w-6" />
        <Mic className="absolute -bottom-0.5 -left-1 h-4 w-4 fill-[#00a884] text-[#00a884]" />
      </span>
    </span>
  );
}
