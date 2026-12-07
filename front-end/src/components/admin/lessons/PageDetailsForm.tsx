import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LESSON_PAGE_DESCRIPTION_MAX,
  LESSON_PAGE_TITLE_MAX,
  updateLessonPage,
  type AdminLessonPage,
} from "@/lib/lessonPages";
import type { ApiError } from "@/lib/lessons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  sameTranslations,
  translationsToSave,
  type Translations,
} from "@/lib/translations";
import { TranslationFields } from "./TranslationFields";

interface Props {
  page: AdminLessonPage;
  onSaved: (page: AdminLessonPage) => void;
  /** Reports whether title/description differ from what is saved. Must be a stable callback. */
  onDirtyChange: (dirty: boolean) => void;
}

/** The page's own title and optional description, edited in the page builder. */
export function PageDetailsForm({ page, onSaved, onDirtyChange }: Props) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(page.title);
  const [description, setDescription] = useState(page.description);
  // Spec 082: optional Romanian/English title and subtitle.
  const [translations, setTranslations] = useState<Translations | undefined>(
    page.translations ?? undefined,
  );
  // Visitors never see a theory page's title (one scrollable page), so it is not translated.
  const isTheory = page.lessonKind === "THEORY";
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty =
    title.trim() !== page.title ||
    description.trim() !== page.description ||
    !sameTranslations(translations, page.translations);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const save = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError(t("pageBlocks.titleRequired"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await updateLessonPage(page.id, {
        title: cleanTitle,
        description: description.trim(),
        translations: translationsToSave(translations, {
          title: isTheory ? null : cleanTitle,
          description,
        }),
      });
      setTitle(updated.title);
      setDescription(updated.description);
      setTranslations(updated.translations ?? undefined);
      onSaved(updated);
      setSaved(true);
    } catch (e) {
      const message = (e as ApiError | undefined)?.message;
      setError(message ?? t("pageBlocks.detailsError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-lg border bg-card p-4">
      <div className="space-y-1.5">
        <Label htmlFor="page-title">{t("pageBlocks.titleLabel")}</Label>
        <Input
          id="page-title"
          value={title}
          maxLength={LESSON_PAGE_TITLE_MAX}
          onChange={(e) => {
            setTitle(e.target.value);
            setSaved(false);
          }}
        />
        {!isTheory && (
          <TranslationFields
            kind="plain"
            field="title"
            label={t("pageBlocks.titleLabel")}
            original={title}
            translations={translations}
            onChange={(next) => {
              setTranslations(next);
              setSaved(false);
            }}
            maxLength={LESSON_PAGE_TITLE_MAX}
          />
        )}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="page-description">
          {t("pageBlocks.descriptionLabel")}
        </Label>
        <Textarea
          id="page-description"
          value={description}
          maxLength={LESSON_PAGE_DESCRIPTION_MAX}
          rows={3}
          onChange={(e) => {
            setDescription(e.target.value);
            setSaved(false);
          }}
        />
        <p className="text-xs text-muted-foreground">
          {description.length}/{LESSON_PAGE_DESCRIPTION_MAX}
        </p>
        <TranslationFields
          kind="multiline"
          field="description"
          label={t("pageBlocks.descriptionLabel")}
          original={description}
          translations={translations}
          onChange={(next) => {
            setTranslations(next);
            setSaved(false);
          }}
          maxLength={LESSON_PAGE_DESCRIPTION_MAX}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center justify-end gap-3">
        {saved && !dirty && (
          <span className="text-sm text-muted-foreground">
            {t("pageBlocks.detailsSaved")}
          </span>
        )}
        <Button onClick={save} disabled={saving || !dirty}>
          {saving ? t("pageBlocks.saving") : t("pageBlocks.detailsSave")}
        </Button>
      </div>
    </div>
  );
}
