import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TEXT_BLOCK_MAX_LENGTH,
  hasVisibleText,
  visibleLength,
  type RichTextDoc,
} from "@/lib/pageBlocks";
import {
  sameTranslations,
  translationsToSave,
  type Translations,
} from "@/lib/translations";
import { Button } from "@/components/ui/button";
import { RichTextField } from "./RichTextField";
import { TranslationFields } from "./TranslationFields";

interface Props {
  /** The block's saved document, or null for a new block. */
  initial: RichTextDoc | null;
  /** The block's saved translations (spec 082). */
  initialTranslations?: Translations | null;
  saving: boolean;
  error: string | null;
  onSave: (doc: RichTextDoc, translations: Translations | undefined) => void;
  onCancel: () => void;
  /** Reports whether the text differs from what was loaded (unsaved changes). */
  onDirtyChange: (dirty: boolean) => void;
}

export function TextBlockEditor({
  initial,
  initialTranslations,
  saving,
  error,
  onSave,
  onCancel,
  onDirtyChange,
}: Props) {
  const { t } = useTranslation();
  const baseline = useRef<string | null>(null);
  const [doc, setDoc] = useState<RichTextDoc | null>(null);
  const [translations, setTranslations] = useState<Translations | undefined>(
    initialTranslations ?? undefined,
  );

  const docDirty =
    doc !== null &&
    baseline.current !== null &&
    JSON.stringify(doc) !== baseline.current;
  const dirty =
    docDirty || !sameTranslations(translations, initialTranslations);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  // Leaving edit mode (save, cancel, navigation) clears the unsaved flag.
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const blank = doc === null || !hasVisibleText(doc);
  const tooLong = doc !== null && visibleLength(doc) > TEXT_BLOCK_MAX_LENGTH;

  return (
    <div className="space-y-3">
      <RichTextField
        initial={initial}
        maxLength={TEXT_BLOCK_MAX_LENGTH}
        onChange={(next, created) => {
          if (created) baseline.current = JSON.stringify(next);
          setDoc(next);
        }}
      />
      <TranslationFields
        kind="rich"
        field="doc"
        label={t("pageBlocks.translations.title")}
        original={doc}
        translations={translations}
        onChange={setTranslations}
        maxLength={TEXT_BLOCK_MAX_LENGTH}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("pageBlocks.cancel")}
        </Button>
        <Button
          type="button"
          disabled={saving || blank || tooLong}
          onClick={() =>
            doc && onSave(doc, translationsToSave(translations, { doc }))
          }
        >
          {saving ? t("pageBlocks.saving") : t("pageBlocks.save")}
        </Button>
      </div>
    </div>
  );
}
