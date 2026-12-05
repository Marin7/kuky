import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BUTTON_COLORS,
  BUTTON_LABEL_MAX_LENGTH,
  BUTTON_SIZES,
  type ButtonBlockContent,
  type ButtonColor,
  type ButtonSize,
} from "@/lib/pageBlocks";
import { ButtonBlockView } from "@/components/lessons/ButtonBlockView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  initial: ButtonBlockContent;
  saving: boolean;
  error: string | null;
  onSave: (value: ButtonBlockContent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

// Swatch backgrounds; mirror the colors in ButtonBlockView.
const SWATCH: Record<ButtonColor, string> = {
  primary: "bg-primary",
  blue: "bg-blue-700",
  green: "bg-green-700",
  amber: "bg-amber-400",
  red: "bg-red-700",
  slate: "bg-slate-700",
};

/** Edits a button block's label, color and size with a live preview. */
export function ButtonBlockEditor({
  initial,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const [label, setLabel] = useState(initial.label);
  const [color, setColor] = useState<ButtonColor>(initial.color);
  const [size, setSize] = useState<ButtonSize>(initial.size);
  const [labelError, setLabelError] = useState(false);

  const dirty =
    label !== initial.label || color !== initial.color || size !== initial.size;

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const submit = () => {
    if (label.trim() === "") {
      setLabelError(true);
      return;
    }
    setLabelError(false);
    onSave({ label, color, size });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="button-label">{t("pageBlocks.buttonLabelLabel")}</Label>
        <Input
          id="button-label"
          value={label}
          maxLength={BUTTON_LABEL_MAX_LENGTH}
          onChange={(e) => setLabel(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.characters", {
            count: label.length,
            max: BUTTON_LABEL_MAX_LENGTH,
          })}
        </p>
        {labelError && (
          <p className="text-sm text-destructive">
            {t("pageBlocks.buttonLabelRequired")}
          </p>
        )}
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">
          {t("pageBlocks.buttonColorLabel")}
        </legend>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {BUTTON_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={t(`pageBlocks.buttonColors.${c}`)}
              title={t(`pageBlocks.buttonColors.${c}`)}
              onClick={() => setColor(c)}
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
        <legend className="text-sm font-medium">
          {t("pageBlocks.buttonSizeLabel")}
        </legend>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {BUTTON_SIZES.map((s) => (
            <Button
              key={s}
              type="button"
              role="radio"
              aria-checked={size === s}
              variant={size === s ? "default" : "outline"}
              size="sm"
              onClick={() => setSize(s)}
            >
              {t(`pageBlocks.buttonSizes.${s}`)}
            </Button>
          ))}
        </div>
      </fieldset>

      <div>
        <p className="text-sm font-medium">{t("pageBlocks.buttonPreview")}</p>
        <div className="rounded-md border bg-background px-4">
          <ButtonBlockView content={{ label: label || " ", color, size }} />
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button disabled={saving} onClick={submit}>
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
      </div>
    </div>
  );
}
