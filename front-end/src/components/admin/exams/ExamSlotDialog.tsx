import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { examErrorMessage } from "@/components/exams/examErrorMessage";
import {
  createExamSlot,
  updateExamSlot,
  type AdminExamSlot,
  type ExamSlotInput,
} from "@/lib/exams";

interface ExamSlotDialogProps {
  open: boolean;
  /** The slot being edited, or null to create a new one. */
  slot: AdminExamSlot | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

const EMPTY: ExamSlotInput = {
  date: "",
  time: "09:00",
  classroom: "",
  capacity: 30,
};

/** Create / edit form for an exam slot. Date and time are Romanian local time (FR-025). */
export function ExamSlotDialog({
  open,
  slot,
  onOpenChange,
  onSaved,
}: ExamSlotDialogProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<ExamSlotInput>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      slot
        ? {
            date: slot.date,
            time: slot.time,
            classroom: slot.classroom,
            capacity: slot.capacity,
          }
        : EMPTY,
    );
  }, [open, slot]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const input = { ...form, classroom: form.classroom.trim() };
      if (slot) await updateExamSlot(slot.id, input);
      else await createExamSlot(input);
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(examErrorMessage(t, err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {slot ? t("exams.admin.dialogEdit") : t("exams.admin.dialogCreate")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exam-slot-date">{t("exams.admin.date")}</Label>
              <Input
                id="exam-slot-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exam-slot-time">{t("exams.admin.time")}</Label>
              <Input
                id="exam-slot-time"
                type="time"
                step={300}
                required
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exam-slot-classroom">
              {t("exams.admin.classroom")}
            </Label>
            <Input
              id="exam-slot-classroom"
              required
              maxLength={100}
              value={form.classroom}
              onChange={(e) => setForm({ ...form, classroom: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exam-slot-capacity">
              {t("exams.admin.capacity")}
            </Label>
            <Input
              id="exam-slot-capacity"
              type="number"
              min={1}
              max={1000}
              required
              value={form.capacity}
              onChange={(e) =>
                setForm({ ...form, capacity: Number(e.target.value) })
              }
            />
          </div>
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
              {saving ? t("exams.admin.saving") : t("exams.admin.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
