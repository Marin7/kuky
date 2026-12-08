import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EXAM_LEVELS,
  EXAM_TYPES,
  STUDY_YEARS,
  type ExamLevel,
  type ExamType,
  type StudyYear,
} from "@/lib/exams";
import { MAX_DETAIL, type ExamDetailsValue } from "@/lib/examDetails";

export interface ExamDetailsLabels {
  faculty: string;
  specialization: string;
  studyYear: string;
  examType: string;
  level: string;
  select: string;
}

interface ExamDetailsFieldsProps {
  /** Keeps element ids unique per form. */
  idPrefix: string;
  value: ExamDetailsValue;
  onChange: (value: ExamDetailsValue) => void;
  /** Field labels in the form's language (Romanian for students, Spanish for Paula). */
  labels: ExamDetailsLabels;
  disabled?: boolean;
}

/**
 * Facultate, specializare, an de studiu, tip examen and nivel — shared by the students'
 * public form and the teacher's "add student" dialog. Option labels are always the Romanian
 * ones the students see (`STUDY_YEARS` / `EXAM_TYPES` / `EXAM_LEVELS`).
 */
export function ExamDetailsFields({
  idPrefix,
  value,
  onChange,
  labels,
  disabled,
}: ExamDetailsFieldsProps) {
  const set = <K extends keyof ExamDetailsValue>(
    key: K,
    v: ExamDetailsValue[K],
  ) => onChange({ ...value, [key]: v });

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-faculty`}>{labels.faculty}</Label>
        <Input
          id={`${idPrefix}-faculty`}
          maxLength={MAX_DETAIL}
          disabled={disabled}
          value={value.faculty}
          onChange={(e) => set("faculty", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-specialization`}>
          {labels.specialization}
        </Label>
        <Input
          id={`${idPrefix}-specialization`}
          maxLength={MAX_DETAIL}
          disabled={disabled}
          value={value.specialization}
          onChange={(e) => set("specialization", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-study-year`}>{labels.studyYear}</Label>
        <Select
          value={value.studyYear}
          disabled={disabled}
          onValueChange={(v) => set("studyYear", v as StudyYear)}
        >
          <SelectTrigger id={`${idPrefix}-study-year`}>
            <SelectValue placeholder={labels.select} />
          </SelectTrigger>
          <SelectContent>
            {STUDY_YEARS.map((y) => (
              <SelectItem key={y.value} value={y.value}>
                {y.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <fieldset className="space-y-2" disabled={disabled}>
        <legend className="text-sm font-medium leading-none">
          {labels.examType}
        </legend>
        <RadioGroup
          value={value.examType}
          onValueChange={(v) => set("examType", v as ExamType)}
          className="pt-1"
        >
          {EXAM_TYPES.map((o) => (
            <div key={o.value} className="flex items-start gap-2">
              <RadioGroupItem
                id={`${idPrefix}-type-${o.value}`}
                value={o.value}
                className="mt-0.5"
              />
              <Label
                htmlFor={`${idPrefix}-type-${o.value}`}
                className="font-normal leading-snug"
              >
                {o.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>
      <fieldset className="space-y-2" disabled={disabled}>
        <legend className="text-sm font-medium leading-none">
          {labels.level}
        </legend>
        <RadioGroup
          value={value.level}
          onValueChange={(v) => set("level", v as ExamLevel)}
          className="flex flex-wrap gap-x-5 gap-y-2 pt-1"
        >
          {EXAM_LEVELS.map((o) => (
            <div key={o.value} className="flex items-center gap-2">
              <RadioGroupItem
                id={`${idPrefix}-level-${o.value}`}
                value={o.value}
              />
              <Label
                htmlFor={`${idPrefix}-level-${o.value}`}
                className="whitespace-nowrap font-normal"
              >
                {o.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>
    </>
  );
}
