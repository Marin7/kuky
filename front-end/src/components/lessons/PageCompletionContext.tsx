import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * Which activities of the page on screen the learner has completed during this visit (spec 078).
 * Nothing is stored: mount the provider with `key={page.id}` so every page change (or reload)
 * starts again from nothing, which is also what makes revisited activities fresh.
 */
interface PageCompletionValue {
  doneIds: ReadonlySet<string>;
  markDone: (activityId: string) => void;
}

const PageCompletionContext = createContext<PageCompletionValue | null>(null);

export function PageCompletionProvider({ children }: { children: ReactNode }) {
  const [doneIds, setDoneIds] = useState<ReadonlySet<string>>(() => new Set());
  const markDone = useCallback((activityId: string) => {
    setDoneIds((prev) => {
      if (prev.has(activityId)) return prev;
      const next = new Set(prev);
      next.add(activityId);
      return next;
    });
  }, []);
  const value = useMemo(() => ({ doneIds, markDone }), [doneIds, markDone]);
  return (
    <PageCompletionContext.Provider value={value}>
      {children}
    </PageCompletionContext.Provider>
  );
}

/**
 * Reports that an activity is completed (right answer, or revealed where that exists). Once
 * reported it stays done for the visit. Outside a provider (builder previews) it does nothing.
 */
export function useReportActivityDone(activityId: string, done: boolean) {
  const ctx = useContext(PageCompletionContext);
  const markDone = ctx?.markDone;
  useEffect(() => {
    if (done && markDone) markDone(activityId);
  }, [done, activityId, markDone]);
}

/** The activities completed so far on this page (empty outside a provider). */
export function useDoneActivityIds(): ReadonlySet<string> {
  return useContext(PageCompletionContext)?.doneIds ?? EMPTY;
}

const EMPTY: ReadonlySet<string> = new Set();
