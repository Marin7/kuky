import { useTranslation } from "react-i18next";
import { Check, Play, Square, VolumeX } from "lucide-react";
import type { ChatPublicMessage } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { useBlockAudio } from "./PageAudioContext";

/** Fixed colours: the bubbles sit on the scene's light background in both themes. */
const BUBBLE =
  "relative w-fit max-w-full rounded-2xl px-4 py-2.5 text-base leading-snug wrap-anywhere shadow-sm";

/** What the character says (spec 099); the tail points down at the drawing below. */
export function SceneBubble({
  blockId,
  speaker,
  line,
}: {
  blockId: string;
  speaker: string;
  line: ChatPublicMessage;
}) {
  const { t } = useTranslation();
  return (
    <div className={cn(BUBBLE, "bg-white text-center text-[#2b2b33]")}>
      {/* Kept between lines, so each new one is announced; the play button stays out of it. */}
      <p aria-live="polite" aria-atomic="true">
        <span className="sr-only">{speaker}: </span>
        {line.audioId ? (
          <span className="sr-only">{t("pageBlocks.sceneAudio")}</span>
        ) : (
          line.text
        )}
      </p>
      {line.audioId && (
        <SceneAudio blockId={blockId} speaker={speaker} line={line} />
      )}
      <span
        aria-hidden="true"
        className="absolute top-full left-1/2 h-3 w-5 -translate-x-1/2 bg-white [clip-path:polygon(0_0,100%_0,50%_100%)]"
      />
    </div>
  );
}

/** What the learner said, on their side of the scene; ticked when they found it themselves. */
export function SceneReply({ text, right }: { text: string; right: boolean }) {
  const { t } = useTranslation();
  return (
    <p
      className={cn(
        BUBBLE,
        "ml-auto max-w-[85%] rounded-br-none bg-[#2f5d8a] text-left text-white",
      )}
    >
      <span className="sr-only">{t("pageBlocks.chatYou")}: </span>
      {text}
      {right && (
        <Check
          className="ml-2 inline-block h-5 w-5 rounded-full bg-white p-0.5 align-text-bottom text-green-700"
          strokeWidth={3}
          aria-hidden="true"
        />
      )}
    </p>
  );
}

/** Heights of the drawn sound wave; decoration only. */
const WAVE = [8, 14, 10, 18, 12, 20, 9, 16, 11, 19, 13, 8];

/**
 * A line that is heard: play, or stop while it plays. Named after the character and never after the clip, whose
 * library name could give the reply away. Used in the scene and in the conversation shown at the end.
 */
export function SceneAudio({
  blockId,
  speaker,
  line,
}: {
  blockId: string;
  speaker: string;
  line: ChatPublicMessage;
}) {
  const { t } = useTranslation();
  const audio = useBlockAudio(`${blockId}:${line.step}`, line);
  const item = t("pageBlocks.chatAudioFrom", { name: speaker });
  const Icon = audio.failed ? VolumeX : audio.playing ? Square : Play;
  return (
    <span className="flex items-center gap-2">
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
          "inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          audio.failed ? "bg-red-700" : "bg-[#2f5d8a] hover:bg-[#264d73]",
        )}
      >
        <Icon className="h-5 w-5 fill-current" aria-hidden="true" />
      </button>
      {audio.failed ? (
        <span role="status" className="text-sm text-red-700">
          {t("lessonView.audio.failed")}
        </span>
      ) : (
        <>
          <span aria-hidden="true" className="flex items-center gap-0.5">
            {WAVE.map((height, i) => (
              <span
                key={i}
                style={{ height }}
                className={cn(
                  "w-1 rounded-full",
                  audio.playing
                    ? "bg-[#2f5d8a] motion-safe:animate-pulse"
                    : "bg-[#9db4c9]",
                )}
              />
            ))}
          </span>
          {/* Always takes its room, so the bubble does not change size. */}
          <span className={cn("text-sm", !audio.playing && "invisible")}>
            {t("pageBlocks.sceneSpeaking")}
          </span>
        </>
      )}
    </span>
  );
}
