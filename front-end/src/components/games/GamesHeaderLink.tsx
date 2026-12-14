import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { gamesIcon } from "@/lib/games";

/** Games icon in the header, right after the course icons, as a section of its own (desktop). */
export function GamesHeaderLink() {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("games.iconLabel")}
      className="hidden items-center border-l border-border/60 pl-3 lg:flex"
    >
      <Link
        to="/juegos"
        title={t("games.iconLabel")}
        aria-label={t("games.iconLabel")}
        className="rounded-md p-1 transition-colors hover:bg-accent/30"
      >
        <img src={gamesIcon} alt="" className="h-8 w-8" />
      </Link>
    </nav>
  );
}
