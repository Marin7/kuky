import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

/**
 * Shown to signed-out visitors on lesson pages: progress is only saved for signed-in accounts.
 * `className` replaces the default spacing/alignment (slide pages put it inside the bottom bar).
 */
export function SignInToSaveNote({
  className = "mt-4 text-center",
}: {
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <p className={`text-sm text-muted-foreground ${className}`}>
      {t("lessonView.signInToSave")}{" "}
      <Link to="/cuenta" className="font-medium text-primary hover:underline">
        {t("lessonView.signInLink")}
      </Link>
    </p>
  );
}
