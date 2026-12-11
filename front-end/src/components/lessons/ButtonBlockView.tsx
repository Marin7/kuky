import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import {
  DEFAULT_BUTTON,
  type ButtonBlockContent,
  type ButtonColor,
  type ButtonSize,
} from "@/lib/pageBlocks";
import { AudioMark } from "./AudioMark";
import { useBlockAudio } from "./PageAudioContext";

// Full class strings so Tailwind can see them at build time. Also the faces of flip cards (spec 080).
export const COLOR_CLASSES: Record<ButtonColor, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  blue: "bg-blue-700 text-white hover:bg-blue-800",
  green: "bg-green-700 text-white hover:bg-green-800",
  amber: "bg-amber-400 text-amber-950 hover:bg-amber-500",
  red: "bg-red-700 text-white hover:bg-red-800",
  slate: "bg-slate-700 text-white hover:bg-slate-800",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  SMALL: "min-h-8 px-3 py-1 text-sm",
  MEDIUM: "min-h-10 px-5 py-2 text-base",
  LARGE: "min-h-12 px-8 py-3 text-lg",
};

interface Props {
  content: ButtonBlockContent;
  /**
   * The block's id (spec 081): with it, a button whose content has a clip plays it on click inside a
   * PageAudioProvider. This is the only place a button's audio is toggled — wrappers (activity answers,
   * drag items, matching items) just pass it on.
   */
  blockId?: string;
  /** Makes the button do something (an activity answer). Without it the button is inert. */
  onClick?: () => void;
  disabled?: boolean;
  /** Result marking of an activity answer: a ring plus an icon, never colour alone. */
  state?: "correct" | "wrong" | null;
  /** Marks the button as the selected item of a drag-and-drop activity (spec 075). */
  pressed?: boolean;
  /** Just the button, without the centered wrapper and margins (inside an activity). */
  bare?: boolean;
  /** Fully rounded ends (pill shape), as the draggable items of a drag-and-drop activity use. */
  pill?: boolean;
}

/**
 * A lesson page button: solid, centered and normal-looking. Inert on its own page; inside an
 * activity it is an answer (`onClick`, `state`). Shared by the public page and the builder preview.
 * Unknown color/size fall back to defaults. With audio (spec 081) a click also toggles its clip: it
 * plays from the start, or stops when this button's clip is the one playing; a disabled button does
 * neither.
 */
export function ButtonBlockView({
  content,
  blockId,
  onClick,
  disabled,
  state,
  pressed,
  bare,
  pill,
}: Props) {
  const { t } = useTranslation();
  const audio = useBlockAudio(blockId, content);
  const color =
    COLOR_CLASSES[content.color] ?? COLOR_CLASSES[DEFAULT_BUTTON.color];
  const size = SIZE_CLASSES[content.size] ?? SIZE_CLASSES[DEFAULT_BUTTON.size];
  const ring =
    state === "correct"
      ? "ring-4 ring-green-500 ring-offset-2"
      : state === "wrong"
        ? "ring-4 ring-red-500 ring-offset-2"
        : "";
  const button = (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={
        audio.hasAudio
          ? () => {
              audio.toggle();
              onClick?.();
            }
          : onClick
      }
      disabled={disabled}
      className={`inline-flex max-w-full items-center justify-center gap-2 whitespace-normal break-words ${pill ? "rounded-full" : "rounded-md"} font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed ${
        onClick || audio.hasAudio ? "cursor-pointer" : ""
      } ${disabled && !state ? "opacity-60" : ""} ${color} ${size} ${ring}`}
    >
      {content.label}
      {audio.hasAudio && (
        <>
          <AudioMark playing={audio.playing} failed={audio.failed} />
          <span className="sr-only">{t("lessonView.audio.hasAudio")}</span>
        </>
      )}
      {state === "correct" && <Check className="h-4 w-4" aria-hidden="true" />}
      {state === "wrong" && <X className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
  if (bare) return button;
  return <div className="my-6 flex justify-center">{button}</div>;
}
