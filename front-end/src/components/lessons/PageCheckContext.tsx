import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

/**
 * One page-level **Comprobar** that turns into **Continuar** (the lesson page, signed-in learners).
 * Every activity with a check step (fill-in, multi-blank, matching, drag-and-drop) registers here
 * how far the learner got; the bottom bar checks all of them at once and then lets the learner
 * continue. Where no provider surrounds the activities (signed-out visitors, the teacher's preview,
 * the builder) `useMergedCheck` answers `false` and each activity keeps its own Comprobar button.
 */
interface Entry {
  /** Every answer of the activity is given, so it can be checked. */
  ready: boolean;
  /** Completed: right answer, or solution revealed. */
  done: boolean;
  /** A check is in flight. */
  busy: boolean;
}

interface PageCheckValue {
  entries: Readonly<Record<string, Entry>>;
  report: (activityId: string, entry: Entry, submit: () => unknown) => void;
  forget: (activityId: string) => void;
  checkAll: () => void;
}

const PageCheckContext = createContext<PageCheckValue | null>(null);

export function PageCheckProvider({
  enabled,
  children,
}: {
  /** False renders the children with no merged check (each activity keeps its own button). */
  enabled: boolean;
  children: ReactNode;
}) {
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const submits = useRef<Record<string, () => unknown>>({});

  const report = useCallback(
    (id: string, entry: Entry, submit: () => unknown) => {
      submits.current[id] = submit;
      setEntries((all) => {
        const prev = all[id];
        if (
          prev &&
          prev.ready === entry.ready &&
          prev.done === entry.done &&
          prev.busy === entry.busy
        ) {
          return all;
        }
        return { ...all, [id]: entry };
      });
    },
    [],
  );

  const forget = useCallback((id: string) => {
    delete submits.current[id];
    setEntries((all) => {
      if (!(id in all)) return all;
      const { [id]: _dropped, ...rest } = all;
      void _dropped;
      return rest;
    });
  }, []);

  const checkAll = useCallback(() => {
    for (const [id, e] of Object.entries(entriesRef.current)) {
      if (!e.done && !e.busy && e.ready) void submits.current[id]?.();
    }
  }, []);

  const value = useMemo(
    () => ({ entries, report, forget, checkAll }),
    [entries, report, forget, checkAll],
  );
  if (!enabled) return <>{children}</>;
  return (
    <PageCheckContext.Provider value={value}>
      {children}
    </PageCheckContext.Provider>
  );
}

/**
 * Called by an activity view with its current state. Returns true when the page-level button does
 * the checking, so the view hides its own Comprobar; false outside a provider.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useMergedCheck(
  activityId: string,
  entry: Entry,
  submit: () => unknown,
): boolean {
  const ctx = useContext(PageCheckContext);
  const report = ctx?.report;
  const forget = ctx?.forget;
  const submitRef = useRef(submit);
  submitRef.current = submit;
  const { ready, done, busy } = entry;
  useEffect(() => {
    report?.(activityId, { ready, done, busy }, () => submitRef.current());
  }, [report, activityId, ready, done, busy]);
  useEffect(() => () => forget?.(activityId), [forget, activityId]);
  return ctx !== null;
}

/**
 * The page-level state for the bottom bar: `null` outside a provider. `pending` counts activities
 * with a check step that are not completed yet; `ready` is whether all of them can be checked now.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function usePageCheck() {
  const ctx = useContext(PageCheckContext);
  if (!ctx) return null;
  const pending = Object.values(ctx.entries).filter((e) => !e.done);
  return {
    pending: pending.length,
    ready: pending.length > 0 && pending.every((e) => e.ready),
    busy: pending.some((e) => e.busy),
    checkAll: ctx.checkAll,
  };
}
