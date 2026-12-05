import {
  DEFAULT_BUTTON,
  type ButtonBlockContent,
  type ButtonColor,
  type ButtonSize,
} from "@/lib/pageBlocks";

// Full class strings so Tailwind can see them at build time.
const COLOR_CLASSES: Record<ButtonColor, string> = {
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

/**
 * A lesson page button: solid, centered, normal-looking and inert (no handler, not disabled).
 * Shared by the public page and the builder preview. Unknown color/size fall back to defaults.
 */
export function ButtonBlockView({ content }: { content: ButtonBlockContent }) {
  const color =
    COLOR_CLASSES[content.color] ?? COLOR_CLASSES[DEFAULT_BUTTON.color];
  const size = SIZE_CLASSES[content.size] ?? SIZE_CLASSES[DEFAULT_BUTTON.size];
  return (
    <div className="my-6 flex justify-center">
      <button
        type="button"
        className={`max-w-full whitespace-normal break-words rounded-md font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${color} ${size}`}
      >
        {content.label}
      </button>
    </div>
  );
}
