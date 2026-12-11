import { useId, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ProgressError } from "@/lib/progress";
import { usePageCheck } from "./PageCheckContext";

/**
 * "Continuar" (spec 078): records the page as completed, then the caller moves on. Disabled, with
 * the reason shown, while the page's activities are not done. A failed save keeps the learner on
 * the page with a message (expired session vs. anything else) and can be retried.
 *
 * Inside a PageCheckProvider the same button first reads **Comprobar** while an activity with a
 * check step (fill-in, multi-blank, matching, drag-and-drop) is not completed: greyed out until
 * every answer is given, then it checks them all. Once they are right (or revealed) it turns into
 * Continuar, the results staying visible in the activities above.
 */
export function ContinueBar({
  canContinue,
  blockedReason,
  onContinue,
}: {
  canContinue: boolean;
  blockedReason?: string;
  onContinue: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const reasonId = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    if (saving || !canContinue) return;
    setSaving(true);
    setError(null);
    try {
      await onContinue();
    } catch (e) {
      setError(
        e instanceof ProgressError && e.status === 401
          ? t("lessonView.sessionExpired")
          : t("lessonView.saveFailed"),
      );
    } finally {
      setSaving(false);
    }
  };

  const pageCheck = usePageCheck();
  if (pageCheck && pageCheck.pending > 0) {
    const canCheck = pageCheck.ready && !pageCheck.busy;
    const checkReason =
      !pageCheck.ready && !pageCheck.busy ? t("lessonView.checkBlocked") : "";
    return (
      <div className="flex items-center justify-end gap-3">
        <div className="min-w-0 text-right text-sm">
          {checkReason && (
            <p id={reasonId} className="text-muted-foreground">
              {checkReason}
            </p>
          )}
        </div>
        <Button
          className="shrink-0"
          onClick={pageCheck.checkAll}
          disabled={!canCheck}
          aria-describedby={checkReason ? reasonId : undefined}
        >
          <Check className="mr-1 h-4 w-4" />
          {t("lessonView.check")}
        </Button>
      </div>
    );
  }

  const showReason = !canContinue && blockedReason;
  // One line: the reason (or the error) to the left of the button, to keep the bar slim.
  return (
    <div className="flex items-center justify-end gap-3">
      <div className="min-w-0 text-right text-sm">
        {showReason && (
          <p id={reasonId} className="text-muted-foreground">
            {blockedReason}
          </p>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </div>
      <Button
        className="shrink-0"
        onClick={handleClick}
        disabled={!canContinue || saving}
        aria-describedby={showReason ? reasonId : undefined}
      >
        {t("lessonView.continue")}
        <ChevronRight className="ml-1 h-4 w-4" />
      </Button>
    </div>
  );
}
