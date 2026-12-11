/**
 * Grid for a row holding several blocks. Rows of 2–3: one column on narrow screens (reading order),
 * N equal columns from `sm` up. Rows of 4–6 (small items such as buttons) do the same: one per line
 * on phones, all N side by side from `sm` up (however narrow), with a smaller gap.
 * Full class strings so Tailwind can see them at build time. A row with a single block is NOT a
 * grid, so pages that were never arranged render exactly as before.
 */
const CELL =
  "items-start [&>*]:min-w-0 [&>*>:first-child]:mt-0 [&>*>:last-child]:mb-0";

const SIDE_BY_SIDE_FROM_SM: Record<number, string> = {
  4: `grid grid-cols-1 gap-4 sm:grid-cols-4 ${CELL}`,
  5: `grid grid-cols-1 gap-3 sm:grid-cols-5 ${CELL}`,
  6: `grid grid-cols-1 gap-3 sm:grid-cols-6 ${CELL}`,
};

export const ROW_GRID_CLASSES: Record<number, string> = {
  2: `grid grid-cols-1 gap-6 sm:grid-cols-2 ${CELL}`,
  3: `grid grid-cols-1 gap-6 sm:grid-cols-3 ${CELL}`,
  ...SIDE_BY_SIDE_FROM_SM,
};

/**
 * Grid for a row INSIDE a group. Rows of 4–6 behave exactly as on the page (stacked on phones,
 * all N side by side from `sm` up). A row of 3 follows the group's own width (container query on
 * `GroupBlockFrame`, which is `@container`), since a group may be one narrow cell of a page row;
 * a row of 2 keeps the screen-based layout it always had, so existing groups look the same.
 */
export const GROUP_ROW_GRID_CLASSES: Record<number, string> = {
  2: ROW_GRID_CLASSES[2],
  3: `grid grid-cols-1 gap-4 @xs:grid-cols-3 ${CELL}`,
  ...SIDE_BY_SIDE_FROM_SM,
};
