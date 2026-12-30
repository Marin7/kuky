import type { SceneCharacterName } from "@/lib/pageBlocks";
import chica from "@/assets/characters/chica.svg";
import martin from "@/assets/characters/martin.svg";
import paula from "@/assets/characters/paula.svg";
import { cn } from "@/lib/utils";

/** Written by content/art/characters.mjs from the lesson picture kit. */
const DRAWINGS: Record<SceneCharacterName, string> = {
  Paula: paula,
  Martin: martin,
  Chica: chica,
};

/**
 * One of the course's characters (spec 099), cut off at the bottom so it stands on the edge below it. Decorative:
 * whoever shows it also writes the name.
 */
export function SceneCharacter({
  name,
  speaking = false,
  className,
}: {
  name: SceneCharacterName;
  /** Sways a little while a clip plays. */
  speaking?: boolean;
  className?: string;
}) {
  return (
    <img
      src={DRAWINGS[name]}
      alt=""
      width={220}
      height={290}
      draggable={false}
      className={cn(
        "w-auto origin-bottom select-none",
        speaking &&
          "motion-safe:animate-[scene-speak_0.9s_ease-in-out_infinite]",
        className,
      )}
    />
  );
}
