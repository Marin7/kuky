import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";

/**
 * An item of a sort activity with two arrows under it, swapping it with the item before or after. Each
 * arrow points to where that neighbour really is: to the side in a row, up or down when the items are
 * stacked (phones, or items placed one per row).
 */
export function SortArrows({
  activityId,
  index,
  total,
  disabled,
  name,
  onMove,
  children,
}: {
  activityId: string;
  index: number;
  total: number;
  disabled: boolean;
  /** The item's own text, for the arrows' accessible names. */
  name: string;
  onMove: (delta: -1 | 1) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [stacked, setStacked] = useState({ prev: false, next: false });

  useEffect(() => {
    const measure = () => {
      const me = ref.current?.getBoundingClientRect();
      if (!me) return;
      const place = (i: number) =>
        document
          .querySelector(`[data-sort-place="${activityId}:${i}"]`)
          ?.getBoundingClientRect();
      const before = place(index - 1);
      const after = place(index + 1);
      const above = before && before.bottom <= me.top;
      const below = after && after.top >= me.bottom;
      // The unusable arrow at each end follows the other one.
      const prev = above ?? below ?? false;
      const next = below ?? above ?? false;
      setStacked((s) =>
        s.prev === prev && s.next === next ? s : { prev, next },
      );
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activityId, index, total]);

  const Prev = stacked.prev ? ArrowUp : ArrowLeft;
  const Next = stacked.next ? ArrowDown : ArrowRight;
  const arrow =
    "flex h-9 w-9 items-center justify-center rounded-full border bg-background text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30";
  return (
    <div ref={ref} data-sort-place={`${activityId}:${index}`}>
      {children}
      <div className="mt-2 flex justify-center gap-2">
        <button
          type="button"
          className={arrow}
          disabled={disabled || index === 0}
          aria-label={t("pageBlocks.sortMovePrev", { name })}
          onClick={() => onMove(-1)}
        >
          <Prev className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={arrow}
          disabled={disabled || index === total - 1}
          aria-label={t("pageBlocks.sortMoveNext", { name })}
          onClick={() => onMove(1)}
        >
          <Next className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
