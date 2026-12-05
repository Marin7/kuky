/**
 * Grid for a row holding several blocks: one column on narrow screens (reading order), N equal
 * columns from `sm` up. Full class strings so Tailwind can see them at build time. A row with a
 * single block is NOT a grid, so pages that were never arranged render exactly as before.
 */
export const ROW_GRID_CLASSES: Record<number, string> = {
  2: "grid grid-cols-1 items-start gap-6 sm:grid-cols-2 [&>*]:min-w-0 [&>*>:first-child]:mt-0 [&>*>:last-child]:mb-0",
  3: "grid grid-cols-1 items-start gap-6 sm:grid-cols-3 [&>*]:min-w-0 [&>*>:first-child]:mt-0 [&>*>:last-child]:mb-0",
};
