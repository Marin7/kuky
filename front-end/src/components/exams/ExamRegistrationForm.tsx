import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExamDetailsFields } from "@/components/exams/ExamDetailsFields";
import {
  EMPTY_DETAILS,
  checkExamDetails,
  type ExamDetailsValue,
} from "@/lib/examDetails";
import { ExamSlotDetails } from "@/components/exams/ExamSlotDetails";
import { useExamTranslation } from "@/components/exams/useExamTranslation";
import {
  examErrorCode,
  examErrorMessage,
} from "@/components/exams/examErrorMessage";
import {
  registerForExam,
  type PublicExamSlot,
  type RegistrantInput,
  type RegistrationConfirmation,
} from "@/lib/exams";

const MAX_NAME = 100;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Errors meaning the slot list shown is out of date.
const STALE_CODES = [
  "EXAM_SLOT_FULL",
  "EXAM_SLOT_CLOSED",
  "EXAM_SLOT_NOT_FOUND",
];

const EMPTY_NAME: RegistrantInput = { lastName: "", firstName: "", email: "" };

interface ExamRegistrationFormProps {
  slot: PublicExamSlot | null;
  /** Called after a successful registration or when the slot list is stale. */
  onSlotsChanged: () => void;
  /** Called when the student starts over after a confirmation. */
  onReset: () => void;
}

export function ExamRegistrationForm({
  slot,
  onSlotsChanged,
  onReset,
}: ExamRegistrationFormProps) {
  const { t } = useExamTranslation();
  const [name, setName] = useState<RegistrantInput>(EMPTY_NAME);
  const [details, setDetails] = useState<ExamDetailsValue>(EMPTY_DETAILS);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] =
    useState<RegistrationConfirmation | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!slot) return;
    const checked = checkExamDetails(details);
    const firstName = name.firstName.trim();
    const lastName = name.lastName.trim();
    const email = name.email.trim();
    if (
      !firstName ||
      !lastName ||
      !email ||
      (!checked.ok && checked.reason === "required")
    ) {
      setError(t("exams.public.required"));
      return;
    }
    if (firstName.length > MAX_NAME || lastName.length > MAX_NAME) {
      setError(t("exams.public.tooLong"));
      return;
    }
    if (!checked.ok) {
      setError(t("exams.public.detailTooLong"));
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setError(t("exams.public.invalidEmail"));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await registerForExam(slot.id, {
        firstName,
        lastName,
        email,
        ...checked.details,
      });
      setConfirmation(result);
      onSlotsChanged();
    } catch (err) {
      setError(examErrorMessage(t, err, { serverMessage: false }));
      const code = examErrorCode(err);
      if (code && STALE_CODES.includes(code)) onSlotsChanged();
    } finally {
      setSubmitting(false);
    }
  };

  const startOver = () => {
    setConfirmation(null);
    setName(EMPTY_NAME);
    setDetails(EMPTY_DETAILS);
    onReset();
  };

  if (confirmation) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-primary/30 bg-primary/5 p-6"
      >
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-primary">
          <CheckCircle2 className="h-5 w-5" aria-hidden />
          {t("exams.public.confirmedTitle")}
        </h2>
        <div className="mt-3">
          <ExamSlotDetails slot={confirmation.slot} />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {t("exams.public.confirmedText", { name: confirmation.firstName })}
        </p>
        <Button variant="outline" className="mt-4" onClick={startOver}>
          {t("exams.public.another")}
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="space-y-4 rounded-2xl border bg-card p-6"
    >
      <h2 className="font-display text-xl font-semibold">
        {t("exams.public.formTitle")}
      </h2>
      {slot ? (
        <ExamSlotDetails slot={slot} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("exams.public.formHint")}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="exam-last-name">{t("exams.public.lastName")}</Label>
          <Input
            id="exam-last-name"
            autoComplete="family-name"
            maxLength={MAX_NAME}
            value={name.lastName}
            onChange={(e) => setName({ ...name, lastName: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exam-first-name">{t("exams.public.firstName")}</Label>
          <Input
            id="exam-first-name"
            autoComplete="given-name"
            maxLength={MAX_NAME}
            value={name.firstName}
            onChange={(e) => setName({ ...name, firstName: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="exam-email">{t("exams.public.email")}</Label>
        <Input
          id="exam-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          value={name.email}
          onChange={(e) => setName({ ...name, email: e.target.value })}
        />
      </div>
      <ExamDetailsFields
        idPrefix="exam"
        value={details}
        onChange={setDetails}
        labels={{
          faculty: t("exams.public.faculty"),
          specialization: t("exams.public.specialization"),
          studyYear: t("exams.public.studyYear"),
          examType: t("exams.public.examType"),
          level: t("exams.public.level"),
          select: t("exams.public.select"),
        }}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={!slot || submitting}
        className="w-full sm:w-auto"
      >
        {submitting ? t("exams.public.submitting") : t("exams.public.submit")}
      </Button>
    </form>
  );
}
