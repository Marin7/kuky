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
  "red-pale": "bg-red-200 text-red-950 hover:brightness-95",
  "orange-pale": "bg-orange-200 text-orange-950 hover:brightness-95",
  "amber-pale": "bg-amber-200 text-amber-950 hover:brightness-95",
  "yellow-pale": "bg-yellow-200 text-yellow-950 hover:brightness-95",
  "lime-pale": "bg-lime-200 text-lime-950 hover:brightness-95",
  "green-pale": "bg-green-200 text-green-950 hover:brightness-95",
  "turquoise-pale": "bg-teal-200 text-teal-950 hover:brightness-95",
  "sky-pale": "bg-sky-200 text-sky-950 hover:brightness-95",
  "blue-pale": "bg-blue-200 text-blue-950 hover:brightness-95",
  "violet-pale": "bg-violet-200 text-violet-950 hover:brightness-95",
  "pink-pale": "bg-pink-200 text-pink-950 hover:brightness-95",
  "coral-pale": "bg-rose-200 text-rose-950 hover:brightness-95",
  "slate-pale": "bg-slate-200 text-slate-950 hover:brightness-95",
  "red-faded": "bg-[oklch(0.74_0.085_22)] text-red-950 hover:brightness-95",
  "orange-faded":
    "bg-[oklch(0.78_0.08_50)] text-orange-950 hover:brightness-95",
  "amber-faded": "bg-[oklch(0.81_0.08_78)] text-amber-950 hover:brightness-95",
  "yellow-faded":
    "bg-[oklch(0.87_0.08_100)] text-yellow-950 hover:brightness-95",
  "lime-faded": "bg-[oklch(0.82_0.08_122)] text-lime-950 hover:brightness-95",
  "green-faded": "bg-[oklch(0.76_0.08_152)] text-green-950 hover:brightness-95",
  "turquoise-faded":
    "bg-[oklch(0.77_0.065_185)] text-teal-950 hover:brightness-95",
  "sky-faded": "bg-[oklch(0.77_0.065_228)] text-sky-950 hover:brightness-95",
  "blue-faded": "bg-[oklch(0.72_0.08_260)] text-blue-950 hover:brightness-95",
  "violet-faded":
    "bg-[oklch(0.73_0.08_295)] text-violet-950 hover:brightness-95",
  "pink-faded": "bg-[oklch(0.77_0.08_350)] text-pink-950 hover:brightness-95",
  "coral-faded": "bg-[oklch(0.8_0.075_12)] text-rose-950 hover:brightness-95",
  "slate-faded": "bg-[oklch(0.83_0.02_255)] text-slate-950 hover:brightness-95",
  "red-bright": "bg-red-600 text-white hover:brightness-95",
  orange: "bg-orange-500 text-orange-950 hover:bg-orange-400",
  amber: "bg-amber-400 text-amber-950 hover:bg-amber-500",
  yellow: "bg-yellow-300 text-yellow-950 hover:bg-yellow-400",
  lime: "bg-lime-400 text-lime-950 hover:bg-lime-500",
  "green-bright": "bg-green-500 text-green-950 hover:brightness-95",
  turquoise: "bg-teal-400 text-teal-950 hover:bg-teal-500",
  sky: "bg-sky-400 text-sky-950 hover:bg-sky-500",
  "blue-bright": "bg-blue-400 text-blue-950 hover:brightness-95",
  "violet-bright": "bg-violet-400 text-violet-950 hover:brightness-95",
  "pink-bright": "bg-pink-400 text-pink-950 hover:brightness-95",
  coral: "bg-rose-400 text-rose-950 hover:bg-rose-300",
  "slate-bright": "bg-slate-500 text-white hover:brightness-95",
  red: "bg-red-700 text-white hover:bg-red-800",
  "orange-dark": "bg-orange-700 text-white hover:brightness-95",
  "amber-dark": "bg-amber-800 text-white hover:brightness-95",
  "yellow-dark": "bg-yellow-800 text-white hover:brightness-95",
  "lime-dark": "bg-lime-700 text-white hover:brightness-95",
  green: "bg-green-700 text-white hover:bg-green-800",
  "turquoise-dark": "bg-teal-700 text-white hover:brightness-95",
  "sky-dark": "bg-sky-700 text-white hover:brightness-95",
  blue: "bg-blue-700 text-white hover:bg-blue-800",
  violet: "bg-violet-600 text-white hover:bg-violet-700",
  pink: "bg-pink-600 text-white hover:bg-pink-700",
  "coral-dark": "bg-rose-800 text-white hover:brightness-95",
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
   * PageAudioProvider. Left out for a button of an activity, whose clip plays only from the sound icon
   * beside it (spec 097, `ItemWithAudio`).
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
