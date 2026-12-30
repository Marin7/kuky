import type { ChatMessage, ChatReply } from "@/lib/pageBlocks";
import type { AttachedAudio } from "./AudioAttachmentField";

/**
 * A message while it is edited: what the teacher wrote in each mode is kept until saving, so trying another mode
 * loses nothing.
 */
export interface ChatMessageDraft {
  /** Stable while the message moves up and down. */
  key: number;
  mode: "TEXT" | "AUDIO";
  text: string;
  audio: AttachedAudio;
  reply: "OPTIONS" | "TEXT" | "NONE";
  options: string[];
  correct: number | null;
  answers: string[];
}

export function chatDraft(key: number, m?: ChatMessage): ChatMessageDraft {
  const reply = m?.reply;
  return {
    key,
    mode: m?.audioId ? "AUDIO" : "TEXT",
    text: m?.text ?? "",
    audio: { audioId: m?.audioId ?? null, audioVersion: m?.audioVersion },
    reply: m ? (reply?.kind ?? "NONE") : "OPTIONS",
    options: reply?.kind === "OPTIONS" ? reply.options : ["", "", ""],
    correct: reply?.kind === "OPTIONS" ? reply.correct : null,
    answers:
      reply?.kind === "TEXT" && reply.answers.length > 0 ? reply.answers : [""],
  };
}

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/** What is saved: only the chosen modes. */
export function chatMessageOf(d: ChatMessageDraft): ChatMessage {
  const reply: ChatReply | null =
    d.reply === "OPTIONS"
      ? { kind: "OPTIONS", options: d.options.map(clean), correct: d.correct }
      : d.reply === "TEXT"
        ? { kind: "TEXT", answers: d.answers.map(clean).filter(Boolean) }
        : null;
  return d.mode === "AUDIO"
    ? { text: "", audioId: d.audio.audioId, reply }
    : { text: clean(d.text), audioId: null, reply };
}

/** The server refuses these: two options that read exactly the same. */
export function hasEqualOptions(m: ChatMessage): boolean {
  if (m.reply?.kind !== "OPTIONS") return false;
  const filled = m.reply.options.filter(Boolean);
  return new Set(filled).size < filled.length;
}
