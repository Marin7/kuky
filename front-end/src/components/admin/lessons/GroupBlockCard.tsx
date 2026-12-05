import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { GROUP_MAX_CHILDREN } from "@/lib/pageLayout";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  childCount: number;
  /** Rendered rows of children (each child already wrapped with its own toolbar; drop zones included). */
  children: ReactNode;
  /** Editor for a text element being created inside this group, if any. */
  newEditor?: ReactNode;
  /** The "add to group" buttons. */
  addBar: ReactNode;
}

/** The builder's view of a group: the visible frame, its "Grupo · n/4" header, children and drop area. */
export function GroupBlockCard({
  childCount,
  children,
  newEditor,
  addBar,
}: Props) {
  const { t } = useTranslation();
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.groupLabel", {
          count: childCount,
          max: GROUP_MAX_CHILDREN,
        })}
      </p>
      {childCount === 0 && !newEditor && (
        <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          {t("pageBlocks.groupEmpty")}
        </p>
      )}
      {children}
      {newEditor}
      {addBar}
    </GroupBlockFrame>
  );
}
