import { useCallback, useEffect, useState } from "react";
import { useExamTranslation } from "@/components/exams/useExamTranslation";
import { Link } from "@tanstack/react-router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ExamSlotDetails } from "@/components/exams/ExamSlotDetails";
import { ExamSlotList } from "@/components/exams/ExamSlotList";
import {
  examErrorCode,
  examErrorMessage,
} from "@/components/exams/examErrorMessage";
import {
  cancelOwnRegistration,
  getExamSlots,
  getOwnRegistration,
  moveOwnRegistration,
  type OwnRegistration,
  type PublicExamSlot,
} from "@/lib/exams";

type State =
  | { kind: "loading" }
  | { kind: "inactive" }
  | { kind: "cancelled" }
  | { kind: "error"; message: string }
  | { kind: "ready"; registration: OwnRegistration };

/**
 * The student's personal management page (FR-011): shows only their own registration,
 * lets them cancel it or move to another upcoming slot with free seats.
 */
export function ExamManageView({ token }: { token: string }) {
  const { t } = useExamTranslation();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [slots, setSlots] = useState<PublicExamSlot[] | null>(null);
  const [target, setTarget] = useState<PublicExamSlot | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    getOwnRegistration(token)
      .then((registration) => setState({ kind: "ready", registration }))
      .catch((err) => {
        if (examErrorCode(err) === "EXAM_REGISTRATION_NOT_FOUND") {
          setState({ kind: "inactive" });
        } else {
          setState({
            kind: "error",
            message: examErrorMessage(t, err, { serverMessage: false }),
          });
        }
      });
  }, [token, t]);

  useEffect(() => {
    load();
  }, [load]);

  const loadSlots = () => {
    setSlots(null);
    getExamSlots()
      .then(setSlots)
      .catch((err) =>
        setActionError(examErrorMessage(t, err, { serverMessage: false })),
      );
  };

  const startMove = () => {
    setNotice(null);
    setActionError(null);
    setTarget(null);
    setMoving(true);
    loadSlots();
  };

  const confirmMove = async () => {
    if (!target) return;
    setBusy(true);
    setActionError(null);
    try {
      const registration = await moveOwnRegistration(token, target.id);
      setState({ kind: "ready", registration });
      setMoving(false);
      setNotice(t("exams.manage.moved"));
    } catch (err) {
      setActionError(examErrorMessage(t, err, { serverMessage: false }));
      loadSlots();
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmCancel = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await cancelOwnRegistration(token);
      setState({ kind: "cancelled" });
    } catch (err) {
      setActionError(examErrorMessage(t, err, { serverMessage: false }));
      load();
    } finally {
      setBusy(false);
    }
  };

  if (state.kind === "loading") {
    return <p className="text-muted-foreground">{t("exams.manage.loading")}</p>;
  }

  if (state.kind === "error") {
    return <p className="text-destructive">{state.message}</p>;
  }

  if (state.kind === "inactive" || state.kind === "cancelled") {
    return (
      <div className="rounded-2xl border bg-card p-6">
        <h2 className="font-display text-xl font-semibold">
          {t("exams.manage.inactiveTitle")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {state.kind === "cancelled"
            ? t("exams.manage.cancelled")
            : t("exams.manage.inactiveText")}
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/examenes">{t("exams.manage.goToExams")}</Link>
        </Button>
      </div>
    );
  }

  const { registration } = state;
  const moveCandidates = (slots ?? []).filter(
    (s) => s.id !== registration.slot.id && s.seatsLeft > 0,
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border bg-card p-6">
        <p className="font-medium">
          {registration.firstName} {registration.lastName}
        </p>
        <div className="mt-3">
          <ExamSlotDetails slot={registration.slot} />
        </div>
        {notice && (
          <p role="status" className="mt-4 text-sm text-primary">
            {notice}
          </p>
        )}
        {!registration.active ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {t("exams.manage.startedText")}
          </p>
        ) : (
          !moving && (
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={startMove}>{t("exams.manage.move")}</Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline">{t("exams.manage.cancel")}</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t("exams.manage.cancelTitle")}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("exams.manage.cancelText")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>
                      {t("exams.manage.keep")}
                    </AlertDialogCancel>
                    <AlertDialogAction disabled={busy} onClick={confirmCancel}>
                      {t("exams.manage.cancelConfirm")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )
        )}
        {actionError && !moving && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {actionError}
          </p>
        )}
      </div>

      {moving && registration.active && (
        <div className="space-y-4 rounded-2xl border bg-card p-6">
          <h2 className="font-display text-xl font-semibold">
            {t("exams.manage.moveTitle")}
          </h2>
          {slots === null ? (
            <p className="text-sm text-muted-foreground">
              {t("exams.public.loading")}
            </p>
          ) : moveCandidates.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("exams.manage.moveEmpty")}
            </p>
          ) : (
            <ExamSlotList
              slots={slots}
              selectedId={target?.id ?? null}
              onSelect={setTarget}
              excludeSlotId={registration.slot.id}
            />
          )}
          {actionError && (
            <p role="alert" className="text-sm text-destructive">
              {actionError}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={!target || busy} onClick={confirmMove}>
              {t("exams.manage.moveConfirm")}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setMoving(false);
                setActionError(null);
              }}
            >
              {t("exams.manage.back")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
