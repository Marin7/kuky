import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { gamesIcon } from "@/lib/games";
import { useSignedIn } from "@/lib/useSignedIn";

/** Invitation shown instead of a game page to signed-out visitors (games are signed-in only). */
export function GamesSignInInvitation() {
  const { t } = useTranslation();
  const location = useRouterState({ select: (s) => s.location });
  const volver = `${location.pathname}${location.searchStr ?? ""}`;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border bg-card p-8 text-center shadow-sm">
      <img src={gamesIcon} alt="" className="h-16 w-16" />
      <h2 className="font-display text-2xl font-semibold">
        {t("games.signIn.title")}
      </h2>
      <p className="text-muted-foreground">{t("games.signIn.body")}</p>
      <Button asChild className="gap-2">
        <Link to="/cuenta" search={{ volver }}>
          <LogIn aria-hidden className="h-4 w-4" />
          {t("games.signIn.cta")}
        </Link>
      </Button>
    </div>
  );
}

/**
 * Renders its children only for signed-in visitors; nothing while the state is unknown (no
 * flash), and the sign-in invitation when signed out.
 */
export function GamesSignInGate({ children }: { children: ReactNode }) {
  const state = useSignedIn();
  if (state === "unknown") return null;
  if (state === "signedOut") return <GamesSignInInvitation />;
  return <>{children}</>;
}
