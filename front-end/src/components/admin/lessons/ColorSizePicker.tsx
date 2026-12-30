import { useTranslation } from "react-i18next";
import {
  BUTTON_COLOR_HUES,
  BUTTON_COLORS,
  BUTTON_SIZES,
  type ButtonColor,
  type ButtonSize,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { COLOR_CLASSES } from "@/components/lessons/ButtonBlockView";

interface Props {
  color: ButtonColor;
  size: ButtonSize;
  onColorChange: (color: ButtonColor) => void;
  onSizeChange: (size: ButtonSize) => void;
  /** Legends for the two groups (buttons and flip cards word them differently). */
  colorLabel: string;
  sizeLabel: string;
}

/** The page-button palette and the three sizes, shared by the button and flip-card editors. */
export function ColorSizePicker({
  color,
  size,
  onColorChange,
  onSizeChange,
  colorLabel,
  sizeLabel,
}: Props) {
  const { t } = useTranslation();
  return (
    <>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">{colorLabel}</legend>
        <div
          className="grid max-w-md gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${BUTTON_COLOR_HUES}, minmax(0, 1fr))`,
          }}
          role="radiogroup"
          aria-label={colorLabel}
        >
          {BUTTON_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={t(`pageBlocks.buttonColors.${c}`)}
              title={t(`pageBlocks.buttonColors.${c}`)}
              onClick={() => onColorChange(c)}
              className={`w-full rounded-full border ${COLOR_CLASSES[c]} ${
                // The site's colour has the first row to itself; the grid of hues starts below it.
                c === "primary" ? "col-span-full mb-1 h-7" : "aspect-square"
              } ${
                color === c
                  ? "border-foreground ring-2 ring-ring ring-offset-2"
                  : "border-black/10"
              }`}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">{sizeLabel}</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {BUTTON_SIZES.map((s) => (
            <Button
              key={s}
              type="button"
              role="radio"
              aria-checked={size === s}
              variant={size === s ? "default" : "outline"}
              size="sm"
              onClick={() => onSizeChange(s)}
            >
              {t(`pageBlocks.buttonSizes.${s}`)}
            </Button>
          ))}
        </div>
      </fieldset>
    </>
  );
}
