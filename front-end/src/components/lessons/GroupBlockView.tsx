import type { ReactNode } from "react";

/**
 * The frame of a group block: its elements stacked vertically inside a bordered box. Shared by the
 * public page and the builder. Leaf blocks bring their own vertical margins, so the first/last
 * one's outer margin is dropped to keep the padding even.
 *
 * `bare` draws no frame at all (no border, background, padding or margin) while keeping the same
 * element, so an activity with nothing to show yet takes no room and its aria-live region stays
 * in place for the feedback that comes later.
 */
export function GroupBlockFrame({
  children,
  className = "",
  bare = false,
}: {
  children: ReactNode;
  className?: string;
  bare?: boolean;
}) {
  return (
    <div
      className={
        bare
          ? "min-w-0"
          : `@container min-w-0 space-y-4 rounded-lg border bg-muted/20 p-4 [&>*>:first-child]:mt-0 [&>*>:last-child]:mb-0 ${className}`
      }
    >
      {children}
    </div>
  );
}
