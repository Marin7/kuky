import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ODD_ONE_OUT_MAX_GROUPS,
  emptyGroup,
  newDraftKey,
  validateGroups,
  type AdminOddOneOutSet,
  type GroupDraft,
  type OddOneOutInput,
} from "@/lib/oddOneOut";
import { cn } from "@/lib/utils";
import { OddOneOutGroupRow } from "./OddOneOutGroupRow";
import { OddOneOutPasteBox } from "./OddOneOutPasteBox";

interface Props {
  /** The set being edited, or null to create one. */
  set: AdminOddOneOutSet | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Saves; resolves to an error message to show, or null when saved. */
  onSave: (input: OddOneOutInput) => Promise<string | null>;
}

/** Create/edit dialog of an "El intruso" set (spec 095): topic, paste box and one row per group. */
export function OddOneOutForm({ set, open, onOpenChange, onSave }: Props) {
  const { t } = useTranslation();
  const [topic, setTopic] = useState(set?.topic ?? "");
  const [groups, setGroups] = useState<GroupDraft[]>(() =>
    (set?.groups ?? []).map((g) => ({
      key: newDraftKey(),
      id: g.id,
      items: g.items.map((i) => ({ ...i })),
      intruderIndex: g.intruderIndex,
      explanation: g.explanation,
    })),
  );
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const check = useMemo(() => validateGroups(topic, groups), [topic, groups]);

  const change = (group: GroupDraft) => {
    setGroups((gs) => gs.map((g) => (g.key === group.key ? group : g)));
    setTouched((s) => new Set(s).add(group.key));
    setServerError(null);
  };
  const remove = (key: string) => {
    setGroups((gs) => gs.filter((g) => g.key !== key));
    setServerError(null);
  };
  const addPasted = (added: GroupDraft[]) => {
    setGroups((gs) => [...gs, ...added]);
    // Pasted groups are checked at once, so problems show straight away.
    setTouched((s) => {
      const next = new Set(s);
      for (const g of added) next.add(g.key);
      return next;
    });
    setServerError(null);
  };

  const submit = async () => {
    setTried(true);
    if (!check.ok || saving) return;
    setSaving(true);
    setServerError(null);
    const error = await onSave({
      topic,
      groups: groups.map((g) => ({
        id: g.id,
        items: g.items,
        intruderIndex: g.intruderIndex,
        explanation: g.explanation,
      })),
    });
    setSaving(false);
    if (error) setServerError(error);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-5xl flex-col gap-0 p-0">
        <DialogHeader className="border-b p-6 pb-4">
          <DialogTitle>
            {set
              ? t("admin.games.oddOneOut.editTitle")
              : t("admin.games.oddOneOut.createTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("admin.games.oddOneOut.description")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {serverError && (
              <p role="alert" className="text-sm text-destructive">
                {serverError}
              </p>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="odd-topic">
                {t("admin.games.oddOneOut.topic")}
              </Label>
              <Input
                id="odd-topic"
                value={topic}
                placeholder={t("admin.games.oddOneOut.topicPlaceholder")}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setServerError(null);
                }}
                aria-invalid={check.topicTooLong}
                aria-describedby="odd-topic-help"
                className="max-w-md"
              />
              <p
                id="odd-topic-help"
                className={
                  check.topicTooLong
                    ? "text-sm text-destructive"
                    : "text-xs text-muted-foreground"
                }
              >
                {check.topicTooLong
                  ? t("admin.games.oddOneOut.errors.topicTooLong")
                  : t("admin.games.oddOneOut.topicHelp")}
              </p>
            </div>
            <OddOneOutPasteBox onAdd={addPasted} />
            <h3 className="font-semibold">
              {t("admin.games.oddOneOut.groupsTitle")}
            </h3>
            {groups.length > 0 && (
              <ol className="flex flex-col gap-2">
                {groups.map((group, i) => (
                  <OddOneOutGroupRow
                    key={group.key}
                    group={group}
                    n={i + 1}
                    problems={check.rows[group.key] ?? []}
                    showProblems={tried || touched.has(group.key)}
                    onChange={change}
                    onRemove={() => remove(group.key)}
                  />
                ))}
              </ol>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setGroups((gs) => [...gs, emptyGroup()])}
              disabled={groups.length >= ODD_ONE_OUT_MAX_GROUPS}
              className="gap-1 self-start"
            >
              <Plus aria-hidden className="h-4 w-4" />
              {t("admin.games.oddOneOut.addGroup")}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-background p-4 sm:px-6">
            <div className="text-sm" aria-live="polite">
              <span
                className={cn(
                  "font-semibold",
                  check.countProblem !== null && tried && "text-destructive",
                )}
              >
                {t("admin.games.oddOneOut.count", { count: groups.length })}
              </span>
              {check.countProblem !== null && tried && (
                <span className="ml-2 text-destructive">
                  {t("admin.games.oddOneOut.errors.count")}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t("admin.games.oddOneOut.cancel")}
              </Button>
              <Button type="submit" disabled={saving || (tried && !check.ok)}>
                {t("admin.games.oddOneOut.save")}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
