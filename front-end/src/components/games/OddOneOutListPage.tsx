import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  GamesSignInGate,
  GamesSignInInvitation,
} from "@/components/games/GamesSignInGate";
import { OddOneOutList } from "@/components/games/OddOneOutList";
import { Skeleton } from "@/components/ui/skeleton";
import { gameBySlug } from "@/lib/games";
import {
  getOddOneOutSets,
  type ApiError,
  type OddOneOutListItem,
} from "@/lib/oddOneOut";

/** The list page of "El intruso" (spec 095). */
export function OddOneOutListPage() {
  const { t } = useTranslation();
  const game = gameBySlug("el-intruso");
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Link
        to="/juegos"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.oddOneOut.backToGames")}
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
  const [sets, setSets] = useState<OddOneOutListItem[] | null>(null);
  const [error, setError] = useState<"signedOut" | "load" | null>(null);

  useEffect(() => {
    getOddOneOutSets()
      .then(setSets)
      .catch((e: ApiError) =>
        setError(e?.status === 401 ? "signedOut" : "load"),
      );
  }, []);

  if (error === "signedOut") return <GamesSignInInvitation />;
  if (error === "load")
    return (
      <p className="text-center text-destructive">
        {t("games.oddOneOut.loadError")}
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
  return <OddOneOutList sets={sets} />;
}
