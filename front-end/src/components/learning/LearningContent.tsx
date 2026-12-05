import { useTranslation } from "react-i18next";
import type { HomeworkItem, SharedPresentationSummary } from "@/lib/learning";
import { LearningMaterialsList } from "./LearningMaterialsList";

interface Props {
  presentations: SharedPresentationSummary[];
  homework: HomeworkItem[];
  onHomeworkChanged: () => void;
}

/** Mi aprendizaje materials: homework, then presentations shared directly, each opening inline. */
export function LearningContent({
  presentations,
  homework,
  onHomeworkChanged,
}: Props) {
  const { t } = useTranslation();

  return (
    <section className="space-y-4">
      <h2 className="font-display text-xl font-bold text-foreground">
        {t("learning.materials.title")}
      </h2>
      {homework.length === 0 && presentations.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("learning.materials.empty")}
        </p>
      ) : (
        <>
          {/* Grouped by kind rather than one mixed list. */}
          {homework.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {t("learning.materials.homework")}
              </h3>
              <LearningMaterialsList
                presentations={[]}
                homework={homework}
                onHomeworkChanged={onHomeworkChanged}
              />
            </div>
          )}
          {presentations.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {t("learning.materials.presentations")}
              </h3>
              <LearningMaterialsList
                presentations={presentations}
                homework={[]}
                onHomeworkChanged={onHomeworkChanged}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
