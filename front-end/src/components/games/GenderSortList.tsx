import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { GenderSortListItem } from "@/lib/genderSort";

/** The numbered word-set cards (spec 093): number, topic and word count — never a word or an article. */
export function GenderSortList({ sets }: { sets: GenderSortListItem[] }) {
  const { t } = useTranslation();

  if (sets.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
        {t("games.genderSort.empty")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-display text-lg font-semibold">
        {t("games.genderSort.listTitle")}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {sets.map((w) => (
          <li key={w.id}>
            <Link
              to="/juegos/el-o-la/$setId"
              params={{ setId: w.id }}
              className="flex h-full flex-col items-center gap-1 rounded-xl border bg-card p-4 text-center shadow-sm transition-colors hover:border-primary/50 hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="font-display text-lg font-semibold">
                {t("games.genderSort.setN", { n: w.number })}
              </span>
              {w.topic && (
                <span className="break-words text-sm font-medium">
                  {w.topic}
                </span>
              )}
              <span className="text-sm text-muted-foreground">
                {t("games.genderSort.words", { count: w.wordCount })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
