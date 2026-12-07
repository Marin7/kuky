import { useTranslation } from "react-i18next";
import { filledLanguages, type Translations } from "@/lib/translations";
import { Badge } from "@/components/ui/badge";

/**
 * A small "RO · EN" badge on a builder block card (spec 082): which translation languages the block
 * has. Renders nothing without translations.
 */
export function TranslationBadge({
  translations,
}: {
  translations: Translations | null | undefined;
}) {
  const { t } = useTranslation();
  const languages = filledLanguages(translations).map((l) => l.toUpperCase());
  if (languages.length === 0) return null;
  const text = languages.join(" · ");
  return (
    <Badge
      variant="outline"
      className="font-normal"
      title={t("pageBlocks.translations.badge", { languages: text })}
    >
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">
        {t("pageBlocks.translations.badge", { languages: text })}
      </span>
    </Badge>
  );
}
