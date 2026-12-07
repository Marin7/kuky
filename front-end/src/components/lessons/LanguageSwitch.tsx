import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LANGUAGE_NATIVE_NAMES,
  TRANSLATION_LANGUAGES,
  type ContentLanguage,
} from "@/lib/translations";
import { LanguageFlag } from "./LanguageFlag";
import { useLessonLanguage } from "./LessonLanguageContext";

/**
 * The lesson text language drop-down (spec 082), in the lesson title line left of the mute control
 * and the close X. Closed it shows the flag of the language texts are shown in; open it lists Español
 * and the languages the shown page offers, each with its flag and native name. Renders nothing on a
 * page without translations, or outside a LessonLanguageProvider.
 */
export function LanguageSwitch() {
  const { t } = useTranslation();
  const state = useLessonLanguage();
  if (!state || state.offered.size === 0) return null;
  const options: ContentLanguage[] = [
    "es",
    ...TRANSLATION_LANGUAGES.filter((lang) => state.offered.has(lang)),
  ];
  const current = state.effective;
  const label = t("lessonView.textLanguage", {
    name: LANGUAGE_NATIVE_NAMES[current],
  });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        title={label}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
      >
        <LanguageFlag lang={current} className="h-[18px] w-[27px]" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {t("lessonView.textLanguageMenu")}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={current}
          onValueChange={(value) => state.setSelected(value as ContentLanguage)}
        >
          {options.map((lang) => (
            <DropdownMenuRadioItem
              key={lang}
              value={lang}
              lang={lang}
              className="gap-2"
            >
              <LanguageFlag lang={lang} />
              {LANGUAGE_NATIVE_NAMES[lang]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
