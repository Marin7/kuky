// Spec 081: whether a page shows its mute control. Works on the blocks a visitor actually gets (the
// published version, incomplete flip cards already left out), so audio on hidden blocks shows nothing.
import type { PageBlock } from "@/lib/pageBlocks";

function blockHasAudio(block: PageBlock): boolean {
  // A chat (spec 098) or a scene (spec 099) may bring its first clip only later on; the server says so from the start.
  if (block.type === "CHAT" || block.type === "SCENE") {
    return (
      block.content.hasAudio ??
      (block.content.messages ?? []).some((m) => m.audioId)
    );
  }
  if (
    block.type !== "BUTTON" &&
    block.type !== "FLIP_CARD" &&
    block.type !== "TEXT" &&
    block.type !== "IMAGE" &&
    block.type !== "TEXT_INPUT"
  ) {
    return false;
  }
  const id = block.content.audioId;
  return typeof id === "string" && id !== "";
}

/** True when a top-level block, or a child of a group, has a clip. */
export function pageHasAudio(blocks: readonly PageBlock[]): boolean {
  return blocks.some(
    (block) =>
      blockHasAudio(block) ||
      (block.type === "GROUP" && (block.children ?? []).some(blockHasAudio)),
  );
}
