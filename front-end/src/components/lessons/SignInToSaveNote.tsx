import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

/** Shown to signed-out visitors on lesson pages: progress is only saved for signed-in accounts. */
export function SignInToSaveNote() {
  const { t } = useTranslation();
  return (
    <p className="mt-4 text-center text-sm text-muted-foreground">
      {t("lessonView.signInToSave")}{" "}
      <Link to="/cuenta" className="font-medium text-primary hover:underline">
        {t("lessonView.signInLink")}
      </Link>
    </p>
  );
}
