import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ContentLanguage, TranslationLanguage } from "@/lib/translations";

/**
 * The language a visitor reads lesson texts in (spec 082). Lasts for the lesson visit: the route
 * renders the provider keyed by the lesson id, so it carries over between pages of the same lesson and
 * resets to Spanish on another lesson or a reload. Nothing is stored. It sits outside the per-page
 * providers, so switching language never remounts a page (typed answers, turned cards, results and the
 * mute choice are kept).
 */
interface LessonLanguageState {
  /** The visitor's choice, remembered for the lesson visit. */
  selected: ContentLanguage;
  setSelected: (lang: ContentLanguage) => void;
  /** The languages the shown page offers besides Spanish (`pageLanguages`). */
  offered: ReadonlySet<TranslationLanguage>;
  /** What texts are shown in: the choice when the page offers it, else Spanish. */
  effective: ContentLanguage;
}

const LessonLanguageContext = createContext<LessonLanguageState | null>(null);

export function LessonLanguageProvider({
  offered,
  children,
}: {
  offered: ReadonlySet<TranslationLanguage>;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState<ContentLanguage>("es");
  const value = useMemo<LessonLanguageState>(
    () => ({
      selected,
      setSelected,
      offered,
      effective: selected !== "es" && offered.has(selected) ? selected : "es",
    }),
    [selected, offered],
  );
  return (
    <LessonLanguageContext.Provider value={value}>
      {children}
    </LessonLanguageContext.Provider>
  );
}

/** The language texts are shown in right now; outside a provider (the teacher's builder) Spanish. */
export function useContentLanguage(): ContentLanguage {
  return useContext(LessonLanguageContext)?.effective ?? "es";
}

/** The full state, for the language switch. */
export function useLessonLanguage(): LessonLanguageState | null {
  return useContext(LessonLanguageContext);
}
