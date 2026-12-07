import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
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
import { ExamSlotDialog } from "@/components/admin/exams/ExamSlotDialog";
import { ExamRegistrationsPanel } from "@/components/admin/exams/ExamRegistrationsPanel";
import { examErrorMessage } from "@/components/exams/examErrorMessage";
import {
  deleteExamSlot,
  formatExamDate,
  getAdminExamSlots,
  type AdminExamSlot,
} from "@/lib/exams";

/** Teacher's "Exámenes" tab: university exam slots and their registrants (specs/058-exam-registration). */
export function ExamsTab() {
  const { t } = useTranslation();
  const [slots, setSlots] = useState<AdminExamSlot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminExamSlot | null>(null);
  const [openSlotId, setOpenSlotId] = useState<string | null>(null);

  const load = useCallback(() => {
    getAdminExamSlots()
      .then((data) => {
        setSlots(data);
        setError(null);
      })
      .catch(() => setError(t("exams.admin.loadError")));
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (slot: AdminExamSlot) => {
    setEditing(slot);
    setDialogOpen(true);
  };

  const remove = async (slot: AdminExamSlot) => {
    try {
      await deleteExamSlot(slot.id);
      if (openSlotId === slot.id) setOpenSlotId(null);
      load();
    } catch (err) {
      setError(examErrorMessage(t, err));
    }
  };

  const upcoming = slots?.filter((s) => s.upcoming) ?? [];
  const past = slots?.filter((s) => !s.upcoming) ?? [];

  const renderSlot = (slot: AdminExamSlot) => {
    const open = openSlotId === slot.id;
    return (
      <li key={slot.id} className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-medium">{formatExamDate(slot.date)}</p>
            <p className="text-sm text-muted-foreground">
              {slot.time} ({t("exams.romanianTime")}) · {slot.classroom}
            </p>
            <p className="mt-1 text-sm">
              {t("exams.admin.seats", {
                taken: slot.seatsTaken,
                capacity: slot.capacity,
              })}
            </p>
            {slot.purgeOn && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("exams.admin.purgeOn", {
                  date: formatExamDate(slot.purgeOn),
                })}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={open ? "secondary" : "outline"}
              size="sm"
              aria-expanded={open}
              onClick={() => setOpenSlotId(open ? null : slot.id)}
            >
              <Users className="mr-1.5 h-4 w-4" aria-hidden />
              {open ? t("exams.admin.hideStudents") : t("exams.admin.students")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => openEdit(slot)}>
              <Pencil className="mr-1.5 h-4 w-4" aria-hidden />
              {t("exams.admin.edit")}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Trash2 className="mr-1.5 h-4 w-4" aria-hidden />
                  {t("exams.admin.delete")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {t("exams.admin.deleteTitle")}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {slot.seatsTaken === 0
                      ? t("exams.admin.deleteEmpty")
                      : slot.upcoming
                        ? t("exams.admin.deleteTextUpcoming", {
                            count: slot.seatsTaken,
                          })
                        : t("exams.admin.deleteTextPast", {
                            count: slot.seatsTaken,
                          })}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>
                    {t("exams.admin.cancel")}
                  </AlertDialogCancel>
                  <AlertDialogAction onClick={() => remove(slot)}>
                    {t("exams.admin.confirmDelete")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
        {open && <ExamRegistrationsPanel slot={slot} onChanged={load} />}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold">
            {t("exams.admin.title")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {t("exams.admin.intro", { path: "/examenes" })}
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden />
          {t("exams.admin.newSlot")}
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {slots === null ? (
        !error && (
          <p className="text-muted-foreground">{t("exams.admin.loading")}</p>
        )
      ) : (
        <>
          <section>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("exams.admin.upcoming")}
            </h3>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("exams.admin.noUpcoming")}
              </p>
            ) : (
              <ul className="space-y-3">{upcoming.map(renderSlot)}</ul>
            )}
          </section>
          <section>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("exams.admin.past")}
            </h3>
            {past.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("exams.admin.noPast")}
              </p>
            ) : (
              <ul className="space-y-3">{past.map(renderSlot)}</ul>
            )}
          </section>
        </>
      )}

      <ExamSlotDialog
        open={dialogOpen}
        slot={editing}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  );
}
