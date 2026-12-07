import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExamSlotDetails } from "@/components/exams/ExamSlotDetails";
import {
  examErrorCode,
  examErrorMessage,
} from "@/components/exams/examErrorMessage";
import {
  registerForExam,
  type PublicExamSlot,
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
  const { t } = useTranslation();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] =
    useState<RegistrationConfirmation | null>(null);

  const validate = (): string | null => {
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      return t("exams.public.required");
    }
    if (
      firstName.trim().length > MAX_NAME ||
      lastName.trim().length > MAX_NAME
    ) {
      return t("exams.public.tooLong");
    }
    if (!EMAIL_RE.test(email.trim())) return t("exams.public.invalidEmail");
    return null;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!slot) return;
    const invalid = validate();
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await registerForExam(slot.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
      });
      setConfirmation(result);
      onSlotsChanged();
    } catch (err) {
      setError(examErrorMessage(t, err));
      const code = examErrorCode(err);
      if (code && STALE_CODES.includes(code)) onSlotsChanged();
    } finally {
      setSubmitting(false);
    }
  };

  const startOver = () => {
    setConfirmation(null);
    setFirstName("");
    setLastName("");
    setEmail("");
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
          <Label htmlFor="exam-first-name">{t("exams.public.firstName")}</Label>
          <Input
            id="exam-first-name"
            autoComplete="given-name"
            maxLength={MAX_NAME}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exam-last-name">{t("exams.public.lastName")}</Label>
          <Input
            id="exam-last-name"
            autoComplete="family-name"
            maxLength={MAX_NAME}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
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
