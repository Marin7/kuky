import { useTranslation } from "react-i18next";
import {
  BUTTON_COLORS,
  BUTTON_SIZES,
  type ButtonColor,
  type ButtonSize,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";

// Swatch backgrounds; mirror the colors in ButtonBlockView.
const SWATCH: Record<ButtonColor, string> = {
  primary: "bg-primary",
  blue: "bg-blue-700",
  green: "bg-green-700",
  amber: "bg-amber-400",
  red: "bg-red-700",
  slate: "bg-slate-700",
};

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
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {BUTTON_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={t(`pageBlocks.buttonColors.${c}`)}
              title={t(`pageBlocks.buttonColors.${c}`)}
              onClick={() => onColorChange(c)}
              className={`h-8 w-8 rounded-full border-2 ${SWATCH[c]} ${
                color === c
                  ? "border-foreground ring-2 ring-ring ring-offset-2"
                  : "border-transparent"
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
