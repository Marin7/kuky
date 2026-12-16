import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { OddOneOutListItem } from "@/lib/oddOneOut";

/** The numbered set cards (spec 095): number, topic and size — never an item. */
export function OddOneOutList({ sets }: { sets: OddOneOutListItem[] }) {
  const { t } = useTranslation();

  if (sets.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
        {t("games.oddOneOut.empty")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-display text-lg font-semibold">
        {t("games.oddOneOut.listTitle")}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {sets.map((s) => (
          <li key={s.id}>
            <Link
              to="/juegos/el-intruso/$setId"
              params={{ setId: s.id }}
              className="flex h-full flex-col items-center gap-1 rounded-xl border bg-card p-4 text-center shadow-sm transition-colors hover:border-primary/50 hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="font-display text-lg font-semibold">
                {t("games.oddOneOut.setN", { n: s.number })}
              </span>
              {s.topic && (
                <span className="break-words text-sm font-medium">
                  {s.topic}
                </span>
              )}
              <span className="text-sm text-muted-foreground">
                {t("games.oddOneOut.groupCount", { count: s.groupCount })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
