import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  /** The builder has unsaved edits open: warn that they are lost too. */
  dirty: boolean;
}

/** Confirms "Descartar cambios" (spec 079): the draft goes back to what students see. */
export function DiscardChangesDialog({
  open,
  onOpenChange,
  onConfirm,
  dirty,
}: Props) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("pagePublish.discardTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("pagePublish.discardBody")}
            {dirty && (
              <>
                {" "}
                <strong>{t("pagePublish.discardUnsaved")}</strong>
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t("pagePublish.discardCancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            onClick={onConfirm}
          >
            {t("pagePublish.discardConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
