import { Link, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

/**
 * Spec 096: shown to signed-out visitors whose progress is kept in this browser — it stays only
 * here, and signing in keeps it on any device. The link brings them back to this page afterwards.
 */
export function GuestProgressNote({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const location = useRouterState({ select: (s) => s.location });
  const volver = `${location.pathname}${location.searchStr ?? ""}`;
  return (
    <p className={`text-muted-foreground ${className}`}>
      {t("lessonView.guestProgressNote")}{" "}
      <Link
        to="/cuenta"
        search={{ volver }}
        className="font-medium text-primary hover:underline"
      >
        {t("lessonView.signInLink")}
      </Link>
    </p>
  );
}
