import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  GamesSignInGate,
  GamesSignInInvitation,
} from "@/components/games/GamesSignInGate";
import { LetterWheelList } from "@/components/games/LetterWheelList";
import { Skeleton } from "@/components/ui/skeleton";
import { gameBySlug } from "@/lib/games";
import {
  getLetterWheels,
  type ApiError,
  type LetterWheelListItem,
} from "@/lib/letterWheel";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/juegos_/rueda-de-letras")({
  head: () => ({
    meta: [
      ...seo({
        title: "La rueda de letras — Destino: Español",
        path: "/juegos/rueda-de-letras",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LetterWheelListPage,
});

function LetterWheelListPage() {
  const { t } = useTranslation();
  const game = gameBySlug("rueda-de-letras");
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Link
        to="/juegos"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.letterWheel.backToGames")}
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
        <WheelsSection />
      </GamesSignInGate>
    </div>
  );
}

function WheelsSection() {
  const { t } = useTranslation();
  const [wheels, setWheels] = useState<LetterWheelListItem[] | null>(null);
  const [error, setError] = useState<"signedOut" | "load" | null>(null);

  useEffect(() => {
    getLetterWheels()
      .then(setWheels)
      .catch((e: ApiError) =>
        setError(e?.status === 401 ? "signedOut" : "load"),
      );
  }, []);

  if (error === "signedOut") return <GamesSignInInvitation />;
  if (error === "load")
    return (
      <p className="text-center text-destructive">
        {t("games.letterWheel.loadError")}
      </p>
    );
  if (!wheels)
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  return <LetterWheelList wheels={wheels} />;
}
