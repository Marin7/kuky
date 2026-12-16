import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  GamesSignInGate,
  GamesSignInInvitation,
} from "@/components/games/GamesSignInGate";
import { GenderSortList } from "@/components/games/GenderSortList";
import { Skeleton } from "@/components/ui/skeleton";
import { gameBySlug } from "@/lib/games";
import {
  getGenderSortSets,
  type ApiError,
  type GenderSortListItem,
} from "@/lib/genderSort";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/juegos_/el-o-la")({
  head: () => ({
    meta: [
      ...seo({
        title: "¿El o la? — Destino: Español",
        path: "/juegos/el-o-la",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: GenderSortListPage,
});

function GenderSortListPage() {
  const { t } = useTranslation();
  const game = gameBySlug("el-o-la");
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Link
        to="/juegos"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.genderSort.backToGames")}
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
      <GamesSignInGate>
        <SetsSection />
      </GamesSignInGate>
    </div>
  );
}

function SetsSection() {
  const { t } = useTranslation();
  const [sets, setSets] = useState<GenderSortListItem[] | null>(null);
  const [error, setError] = useState<"signedOut" | "load" | null>(null);

  useEffect(() => {
    getGenderSortSets()
      .then(setSets)
      .catch((e: ApiError) =>
        setError(e?.status === 401 ? "signedOut" : "load"),
      );
  }, []);

  if (error === "signedOut") return <GamesSignInInvitation />;
  if (error === "load")
    return (
      <p className="text-center text-destructive">
        {t("games.genderSort.loadError")}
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
  return <GenderSortList sets={sets} />;
}
