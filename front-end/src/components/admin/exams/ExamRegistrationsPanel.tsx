import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, Trash2, UserPlus } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { examErrorMessage } from "@/components/exams/examErrorMessage";
import { ExamRegistrantDialog } from "./ExamRegistrantDialog";
import {
  EXAM_LEVELS,
  EXAM_TYPES,
  STUDY_YEARS,
  downloadRegistrationsCsv,
  formatRegisteredAt,
  getSlotRegistrations,
  removeRegistration,
  type AdminExamRegistration,
  type AdminExamSlot,
} from "@/lib/exams";

// Registrations older than the detail fields (V33_2) have none: shown as a dash.
const NONE = "—";

interface ExamRegistrationsPanelProps {
  slot: AdminExamSlot;
  /** Seat counts changed: the parent reloads its slot list. */
  onChanged: () => void;
}

/** Teacher's list of one slot's registrants: add by hand, remove, export CSV (FR-019 – FR-022). */
export function ExamRegistrationsPanel({
  slot,
  onChanged,
}: ExamRegistrationsPanelProps) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<AdminExamRegistration[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(() => {
    getSlotRegistrations(slot.id)
      .then(setRows)
      .catch((err) => setError(examErrorMessage(t, err)));
  }, [slot.id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: string) => {
    setError(null);
    try {
      await removeRegistration(id);
      load();
      onChanged();
    } catch (err) {
      setError(examErrorMessage(t, err));
    }
  };

  const exportCsv = async () => {
    setError(null);
    try {
      await downloadRegistrationsCsv(slot);
    } catch {
      setError(t("exams.admin.actionError"));
    }
  };

  return (
    <div className="space-y-4 border-t bg-muted/30 p-4">
      {rows === null ? (
        <p className="text-sm text-muted-foreground">
          {t("exams.admin.loading")}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("exams.admin.registrationsEmpty")}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("exams.admin.lastName")}</TableHead>
              <TableHead>{t("exams.admin.firstName")}</TableHead>
              <TableHead>{t("exams.admin.email")}</TableHead>
              <TableHead>
                {t("exams.admin.faculty")} / {t("exams.admin.specialization")}
              </TableHead>
              <TableHead>{t("exams.admin.studyYear")}</TableHead>
              <TableHead>{t("exams.admin.examType")}</TableHead>
              <TableHead>{t("exams.admin.level")}</TableHead>
              <TableHead>{t("exams.admin.registeredAt")}</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">
                  {r.lastName}
                  {r.source === "ADMIN" && (
                    <Badge variant="secondary" className="ml-2">
                      {t("exams.admin.addedByYou")}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{r.firstName}</TableCell>
                <TableCell className="whitespace-nowrap">{r.email}</TableCell>
                <TableCell className="min-w-40">
                  {r.faculty ?? NONE}
                  {r.specialization && (
                    <span className="block text-xs text-muted-foreground">
                      {r.specialization}
                    </span>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {STUDY_YEARS.find((y) => y.value === r.studyYear)?.short ??
                    NONE}
                </TableCell>
                <TableCell
                  className="whitespace-nowrap"
                  title={EXAM_TYPES.find((o) => o.value === r.examType)?.label}
                >
                  {r.examType ?? NONE}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {EXAM_LEVELS.find((o) => o.value === r.level)?.label ?? NONE}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatRegisteredAt(r.registeredAt)}
                </TableCell>
                <TableCell>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${t("exams.admin.remove")}: ${r.firstName} ${r.lastName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t("exams.admin.removeTitle", {
                            name: `${r.firstName} ${r.lastName}`,
                          })}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {slot.upcoming
                            ? t("exams.admin.removeTextUpcoming")
                            : t("exams.admin.removeTextPast")}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>
                          {t("exams.admin.cancel")}
                        </AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(r.id)}>
                          {t("exams.admin.remove")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {slot.upcoming && (
        <>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" aria-hidden />
            {t("exams.admin.add")}
          </Button>
          <ExamRegistrantDialog
            open={addOpen}
            slotId={slot.id}
            onOpenChange={setAddOpen}
            onAdded={() => {
              load();
              onChanged();
            }}
          />
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={exportCsv}
        disabled={!rows?.length}
      >
        <Download className="mr-1.5 h-4 w-4" aria-hidden />
        {t("exams.admin.exportCsv")}
      </Button>
    </div>
  );
}
