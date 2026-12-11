import type { ReactNode } from "react";

/**
 * The frame of a group block: its elements stacked vertically inside a bordered box. Shared by the
 * public page and the builder. Leaf blocks bring their own vertical margins, so the first/last
 * one's outer margin is dropped to keep the padding even.
 */
export function GroupBlockFrame({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`@container min-w-0 space-y-4 rounded-lg border bg-muted/20 p-4 [&>*>:first-child]:mt-0 [&>*>:last-child]:mb-0 ${className}`}
    >
      {children}
    </div>
  );
}
