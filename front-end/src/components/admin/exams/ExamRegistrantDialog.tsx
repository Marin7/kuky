import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExamDetailsFields } from "@/components/exams/ExamDetailsFields";
import {
  EMPTY_DETAILS,
  checkExamDetails,
  type ExamDetailsValue,
} from "@/lib/examDetails";
import { examErrorMessage } from "@/components/exams/examErrorMessage";
import { addRegistration, type RegistrantInput } from "@/lib/exams";

const MAX_NAME = 100;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const EMPTY_NAME: RegistrantInput = { lastName: "", firstName: "", email: "" };

interface ExamRegistrantDialogProps {
  open: boolean;
  slotId: string;
  onOpenChange: (open: boolean) => void;
  /** A student was added: reload the list and the seat counts. */
  onAdded: () => void;
}

/** Teacher adds a student by hand, with the same fields as the students' form (FR-021). */
export function ExamRegistrantDialog({
  open,
  slotId,
  onOpenChange,
  onAdded,
}: ExamRegistrantDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState<RegistrantInput>(EMPTY_NAME);
  const [details, setDetails] = useState<ExamDetailsValue>(EMPTY_DETAILS);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(EMPTY_NAME);
    setDetails(EMPTY_DETAILS);
    setError(null);
  }, [open]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const firstName = name.firstName.trim();
    const lastName = name.lastName.trim();
    const email = name.email.trim();
    const checked = checkExamDetails(details);
    if (
      !firstName ||
      !lastName ||
      !email ||
      (!checked.ok && checked.reason === "required")
    ) {
      setError(t("exams.admin.required"));
      return;
    }
    if (
      firstName.length > MAX_NAME ||
      lastName.length > MAX_NAME ||
      !checked.ok
    ) {
      setError(t("exams.admin.tooLong"));
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setError(t("exams.admin.invalidEmail"));
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await addRegistration(slotId, {
        firstName,
        lastName,
        email,
        ...checked.details,
      });
      onAdded();
      onOpenChange(false);
    } catch (err) {
      setError(examErrorMessage(t, err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("exams.admin.addTitle")}</DialogTitle>
          <DialogDescription>{t("exams.admin.addIntro")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-exam-last-name">
                {t("exams.admin.lastName")}
              </Label>
              <Input
                id="admin-exam-last-name"
                maxLength={MAX_NAME}
                disabled={saving}
                value={name.lastName}
                onChange={(e) => setName({ ...name, lastName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-exam-first-name">
                {t("exams.admin.firstName")}
              </Label>
              <Input
                id="admin-exam-first-name"
                maxLength={MAX_NAME}
                disabled={saving}
                value={name.firstName}
                onChange={(e) =>
                  setName({ ...name, firstName: e.target.value })
                }
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-exam-email">{t("exams.admin.email")}</Label>
            <Input
              id="admin-exam-email"
              type="email"
              maxLength={254}
              disabled={saving}
              value={name.email}
              onChange={(e) => setName({ ...name, email: e.target.value })}
            />
          </div>
          <ExamDetailsFields
            idPrefix="admin-exam"
            value={details}
            onChange={setDetails}
            disabled={saving}
            labels={{
              faculty: t("exams.admin.faculty"),
              specialization: t("exams.admin.specialization"),
              studyYear: t("exams.admin.studyYearLong"),
              examType: t("exams.admin.examTypeLong"),
              level: t("exams.admin.levelLong"),
              select: t("exams.admin.select"),
            }}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("exams.admin.cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? t("exams.admin.adding") : t("exams.admin.add")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
