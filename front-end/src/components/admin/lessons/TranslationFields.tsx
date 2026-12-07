import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, Languages } from "lucide-react";
import type { RichTextDoc } from "@/lib/pageBlocks";
import {
  TRANSLATION_LANGUAGES,
  docHasText,
  hasFieldTranslation,
  type TranslationFields as Fields,
  type TranslationLanguage,
  type Translations,
} from "@/lib/translations";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { RichTextField } from "./RichTextField";

type PlainField = Exclude<keyof Fields, "doc">;

type Props = {
  /** The Spanish field's label, e.g. "Título" — used for the inputs' accessible names. */
  label: string;
  /** The block's (or page's) whole translations; this section edits only `field`. */
  translations: Translations | undefined;
  onChange: (translations: Translations | undefined) => void;
  maxLength: number;
} & (
  | { kind: "plain" | "multiline"; field: PlainField; original: string }
  | { kind: "rich"; field: "doc"; original: RichTextDoc | null }
);

/** True when the Spanish original holds some text (a translation needs one). */
function originalHasText(original: string | RichTextDoc | null): boolean {
  if (original === null) return false;
  return typeof original === "string"
    ? original.trim() !== ""
    : docHasText(original);
}

/**
 * The optional Romanian/English versions of one text (spec 082), under its Spanish field in the
 * builder's editors: a collapsible "Traducciones" section (open when one exists) with Rumano/Inglés
 * tabs. Without a Spanish original the inputs are disabled with a hint, and any translations still
 * held are announced as removed on save (the editors drop them; the server refuses them anyway).
 */
export function TranslationFields(props: Props) {
  const { label, translations, onChange, maxLength, kind, field } = props;
  const { t } = useTranslation();
  const baseId = useId();
  const [open, setOpen] = useState(() =>
    hasFieldTranslation(translations, field),
  );
  const hasOriginal = originalHasText(props.original);
  const filled = TRANSLATION_LANGUAGES.filter((lang) =>
    hasFieldTranslation({ [lang]: translations?.[lang] }, field),
  );

  const set = (
    lang: TranslationLanguage,
    value: string | RichTextDoc | undefined,
  ) => {
    const fields: Fields = { ...(translations?.[lang] ?? {}) };
    if (value === undefined) delete fields[field];
    else (fields as Record<string, unknown>)[field] = value;
    onChange({ ...(translations ?? {}), [lang]: fields });
  };

  const languageName = (lang: TranslationLanguage) =>
    t(`pageBlocks.translations.${lang}`);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="rounded-md border border-dashed"
    >
      <CollapsibleTrigger className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none">
        <Languages
          className="h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <span>
          {t("pageBlocks.translations.title")}
          <span className="sr-only"> · {label}</span>
        </span>
        {filled.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {filled.map((l) => l.toUpperCase()).join(" · ")}
          </span>
        )}
        <ChevronDown
          className={`ml-auto h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 px-3 pb-3">
        {!hasOriginal && (
          <p className="text-xs text-muted-foreground">
            {t("pageBlocks.translations.needsOriginal")}
          </p>
        )}
        {!hasOriginal && filled.length > 0 && (
          <p className="text-xs text-destructive" role="status">
            {t("pageBlocks.translations.willRemove")}
          </p>
        )}
        <Tabs defaultValue="ro">
          <TabsList>
            {TRANSLATION_LANGUAGES.map((lang) => (
              <TabsTrigger key={lang} value={lang}>
                {languageName(lang)}
              </TabsTrigger>
            ))}
          </TabsList>
          {TRANSLATION_LANGUAGES.map((lang) => {
            const name = t("pageBlocks.translations.fieldLabel", {
              field: label,
              language: languageName(lang),
            });
            const inputId = `${baseId}-${lang}`;
            if (kind === "rich") {
              return (
                <TabsContent key={lang} value={lang}>
                  {hasOriginal ? (
                    <RichTextField
                      initial={translations?.[lang]?.doc ?? null}
                      maxLength={maxLength}
                      ariaLabel={name}
                      lang={lang}
                      onChange={(doc, created) => {
                        if (created) return;
                        set(lang, docHasText(doc) ? doc : undefined);
                      }}
                    />
                  ) : null}
                </TabsContent>
              );
            }
            const value =
              (translations?.[lang]?.[field as PlainField] as
                | string
                | undefined) ?? "";
            const common = {
              id: inputId,
              value,
              lang,
              maxLength,
              disabled: !hasOriginal,
              "aria-label": name,
              onChange: (
                e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
              ) =>
                set(lang, e.target.value === "" ? undefined : e.target.value),
            };
            return (
              <TabsContent key={lang} value={lang} className="space-y-1">
                {kind === "multiline" ? (
                  <Textarea rows={3} {...common} />
                ) : (
                  <Input {...common} />
                )}
                <p className="text-xs text-muted-foreground">
                  {value.length}/{maxLength}
                </p>
              </TabsContent>
            );
          })}
        </Tabs>
      </CollapsibleContent>
    </Collapsible>
  );
}
