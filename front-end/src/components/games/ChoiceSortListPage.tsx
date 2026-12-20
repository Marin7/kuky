import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ChoiceSortList } from "@/components/games/ChoiceSortList";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SORT_KINDS,
  getChoiceSortSets,
  type ChoiceSortListItem,
  type SortKind,
} from "@/lib/choiceSort";
import { gameBySlug } from "@/lib/games";

/** The list page of a two-box sorting game (specs 093, 094): only the sets of `kind`. */
export function ChoiceSortListPage({ kind }: { kind: SortKind }) {
  const { t } = useTranslation();
  const game = gameBySlug(SORT_KINDS[kind].routeSlug);
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Link
        to="/juegos"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.choiceSort.backToGames")}
      </Link>
      <header className="mb-8 flex items-start gap-4">
        <img src={game.icon} alt="" className="h-14 w-14 shrink-0" />
        <div>
          <h1 className="font-display text-3xl font-semibold md:text-4xl">
            {t(game.nameKey)}
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            {t(game.howToKey)}
          </p>
        </div>
      </header>
      <SetsSection key={kind} kind={kind} />
    </div>
  );
}

function SetsSection({ kind }: { kind: SortKind }) {
  const { t } = useTranslation();
  const [sets, setSets] = useState<ChoiceSortListItem[] | null>(null);
  const [error, setError] = useState<"load" | null>(null);

  useEffect(() => {
    getChoiceSortSets(kind)
      .then(setSets)
      .catch(() => setError("load"));
  }, [kind]);

  if (error === "load")
    return (
      <p className="text-center text-destructive">
        {t("games.choiceSort.loadError")}
      </p>
    );
  if (!sets)
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  return <ChoiceSortList kind={kind} sets={sets} />;
}
