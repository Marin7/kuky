import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  setPagePresentation,
  type AdminLessonPage,
  type PagePresentation,
} from "@/lib/lessonPages";

interface Props {
  pageId: string;
  /** The page's saved DRAFT presentation. */
  value: PagePresentation;
  onSaved: (page: AdminLessonPage) => void;
}

/**
 * Spec 085: the page builder's Desplazamiento / Diapositiva switch, next to Publicar. Saved to the
 * draft as soon as it is clicked (no Guardar, never an "unsaved edit"): optimistic, reverted with an
 * error message if the save fails. The caller hides it for theory lessons.
 */
export function PresentationSwitch({ pageId, value, onSaved }: Props) {
  const { t } = useTranslation();
  const [shown, setShown] = useState<PagePresentation>(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  // Follows the saved value (e.g. after Descartar cambios).
  useEffect(() => setShown(value), [value]);

  const change = async (next: string) => {
    // A single-choice toggle group reports "" when the selected item is clicked again: ignore it.
    if (next !== "FLOW" && next !== "SLIDE") return;
    if (next === shown || saving) return;
    const previous = shown;
    setShown(next);
    setSaving(true);
    setError(false);
    try {
      onSaved(await setPagePresentation(pageId, next));
    } catch {
      setShown(previous);
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <ToggleGroup
        type="single"
        size="sm"
        variant="outline"
        value={shown}
        onValueChange={change}
        disabled={saving}
        aria-label={t("pagePresentation.label")}
      >
        <ToggleGroupItem value="FLOW">
          {t("pagePresentation.flow")}
        </ToggleGroupItem>
        <ToggleGroupItem value="SLIDE">
          {t("pagePresentation.slide")}
        </ToggleGroupItem>
      </ToggleGroup>
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {t("pagePresentation.saveError")}
        </p>
      )}
    </div>
  );
}
