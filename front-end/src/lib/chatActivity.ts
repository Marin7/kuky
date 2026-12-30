// Chat activity rules (spec 098) shared by the learner view, the builder and the lesson tool in content/ (which
// loads this file with Node, so only type syntax that can be stripped). Mirrors the server's ChatContent.java — keep
// the problems, the segments and the check identical.
import {
  checkChat,
  normalizeAnswer,
  revealChat,
  type ChatMessage,
  type ChatPublicContent,
  type ChatPublicMessage,
  type ChatReplyInput,
  type ChatResult,
  type ChatReveal,
} from "@/lib/pageBlocks";

export type ChatProblemCode =
  | "CONTACT"
  | "NO_REPLY"
  | "EMPTY_MESSAGE"
  | "OPTIONS"
  | "CORRECT"
  | "ANSWERS";

export interface ChatProblem {
  code: ChatProblemCode;
  /** 0-based message, or -1 for the whole conversation. */
  message: number;
}

/** Everything that keeps the conversation hidden from learners, in the server's order. */
export function chatProblems(content: {
  contact: string;
  messages: ChatMessage[];
}): ChatProblem[] {
  const out: ChatProblem[] = [];
  if (content.contact.trim() === "") out.push({ code: "CONTACT", message: -1 });
  if (!content.messages.some((m) => m.reply))
    out.push({ code: "NO_REPLY", message: -1 });
  content.messages.forEach((m, message) => {
    if (m.text.trim() === "" && !m.audioId)
      out.push({ code: "EMPTY_MESSAGE", message });
    if (m.reply?.kind === "OPTIONS") {
      if (m.reply.options.some((o) => o.trim() === ""))
        out.push({ code: "OPTIONS", message });
      if (m.reply.correct === null) out.push({ code: "CORRECT", message });
    } else if (m.reply?.kind === "TEXT" && m.reply.answers.length === 0) {
      out.push({ code: "ANSWERS", message });
    }
  });
  return out;
}

/** The messages after `step`, up to and including the next one that expects a reply (-1: the opening). */
export function nextChatMessages(
  messages: ChatMessage[],
  step: number,
): ChatPublicMessage[] {
  const out: ChatPublicMessage[] = [];
  for (let i = step + 1; i < messages.length; i++) {
    const m = messages[i];
    out.push({
      step: i,
      ...(m.audioId
        ? { audioId: m.audioId, audioVersion: m.audioVersion }
        : { text: m.text }),
      reply:
        m.reply?.kind === "OPTIONS"
          ? { kind: "OPTIONS", options: m.reply.options }
          : m.reply
            ? { kind: "TEXT" }
            : null,
    });
    if (m.reply) break;
  }
  return out;
}

/**
 * Whether a written reply is an accepted one: the whole text; or, when the accepted reply ends in "…"
 * ("Me llamo…"), that start and at least a letter more.
 */
export function chatAnswerMatches(typed: string, accepted: string): boolean {
  const text = normalizeAnswer(typed);
  const whole = normalizeAnswer(accepted);
  const start = whole.replace(/\s*(…|\.{3})$/, "");
  if (start === "" || start === whole) return text !== "" && text === whole;
  return (
    text.startsWith(`${start} `) && /\p{L}/u.test(text.slice(start.length))
  );
}

export interface ChatActions {
  opening: ChatPublicMessage[];
  check: (step: number, reply: ChatReplyInput) => Promise<ChatResult>;
  reveal: (step: number) => Promise<ChatReveal>;
}

/**
 * What a chat needs to be played: against the server for public content, or locally when the content carries
 * `messages` (the teacher's own content — no request is made).
 */
export function chatActions(
  blockId: string,
  content: ChatPublicContent,
): ChatActions {
  const messages = content.messages;
  if (!messages) {
    return {
      opening: content.opening ?? [],
      check: (step, reply) => checkChat(blockId, step, reply),
      reveal: (step) => revealChat(blockId, step),
    };
  }
  const after = (step: number) => ({
    next: nextChatMessages(messages, step),
    ...(content.explanation && !messages.slice(step + 1).some((m) => m.reply)
      ? { explanation: content.explanation }
      : {}),
  });
  return {
    opening: nextChatMessages(messages, -1),
    check: async (step, input) => {
      const reply = messages[step]?.reply;
      const right =
        reply?.kind === "OPTIONS"
          ? "option" in input && input.option === reply.correct
          : reply?.kind === "TEXT" &&
            "answer" in input &&
            reply.answers.some((a) => chatAnswerMatches(input.answer, a));
      return right ? { correct: true, ...after(step) } : { correct: false };
    },
    reveal: async (step) => {
      const reply = messages[step]?.reply;
      return {
        answer: reply?.kind === "TEXT" ? (reply.answers[0] ?? "") : "",
        ...after(step),
      };
    },
  };
}
