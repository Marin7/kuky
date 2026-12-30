import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  isActivityGone,
  type ActivityAnswerResult,
  type ButtonBlockContent,
  type DragDropPlacements,
} from "@/lib/pageBlocks";
import { ButtonBlockView } from "./ButtonBlockView";
import { usePageAudio } from "./PageAudioContext";
import { useSlideScale } from "./SlideScaleContext";
import {
  emptyPlacements,
  isComplete,
  placeChip,
  removeFromBlank,
} from "@/lib/dragDropPlacement";

/** What a visitor has done in one linked drag-and-drop activity. Client state only: a reload resets it. */
export type LinkedStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "wrong" }
  | { kind: "correct"; explanation?: string };

interface Arrangement {
  placements: DragDropPlacements;
  /** Instant activities: right/wrong by target index; a filled target without one is being checked. */
  marks: Record<number, boolean>;
  selected: string | null;
  status: LinkedStatus;
  failed: boolean;
  /** The failure is a stale activity (spec 079), not a network/server error. */
  stale?: boolean;
}

type Check = (placements: DragDropPlacements) => Promise<ActivityAnswerResult>;

/** How long a wrong item stays in its target, marked, in an instant activity. */
const WRONG_ITEM_MS = 1000;

const NO_CLIPS: Record<string, string> = {};
const NO_IDS: ReadonlySet<string> = new Set();

interface ContextValue {
  /** Activities that check every item as soon as it is placed. */
  instantIds: ReadonlySet<string>;
  /** Label (button text / text box label) of every block of the page, by id. */
  labels: Record<string, string>;
  targetsOf: Record<string, string[]>;
  states: Record<string, Arrangement>;
  register: (activityId: string, targetIds: string[], check: Check) => void;
  select: (activityId: string, itemId: string) => void;
  activate: (activityId: string, targetId: string) => void;
  place: (activityId: string, targetId: string, itemId: string) => void;
  runCheck: (activityId: string) => Promise<void>;
}

const LinkedContext = createContext<ContextValue | null>(null);

/** Drag ids carry the activity so an item can only land on a target of its own activity. */
export const itemDragId = (activityId: string, itemId: string) =>
  `item:${activityId}:${itemId}`;
export const targetDropId = (activityId: string, targetId: string) =>
  `target:${activityId}:${targetId}`;

function freshState(targetCount: number): Arrangement {
  return {
    placements: emptyPlacements(targetCount),
    marks: {},
    selected: null,
    status: { kind: "idle" },
    failed: false,
  };
}

/**
 * Page-level state of the linked drag-and-drop activities (spec 075): an activity's items (buttons)
 * and targets (text boxes) are ordinary blocks anywhere on the page, so the arrangement, the
 * selected item and the feedback live here, keyed by activity id, with one drag context for the
 * whole page. Each item sits in at most one target (placing it elsewhere moves it). Nothing is
 * stored: a reload resets everything. `labels` maps block ids to the texts shown in the targets.
 *
 * The activities in `instantIds` have no Comprobar: each item is checked when it is placed. A right
 * one stays for good and its clip (`clips`: item id → URL) plays; a wrong one goes back after a second.
 */
export function LinkedDragDropProvider({
  labels,
  instantIds = NO_IDS,
  clips = NO_CLIPS,
  children,
}: {
  labels: Record<string, string>;
  instantIds?: ReadonlySet<string>;
  clips?: Record<string, string>;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [targetsOf, setTargetsOf] = useState<Record<string, string[]>>({});
  const [states, setStates] = useState<Record<string, Arrangement>>({});
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState<ButtonBlockContent | null>(null);
  const { inSlide, scale } = useSlideScale();
  const audio = usePageAudio();
  const statesRef = useRef(states);
  statesRef.current = states;
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const checks = useRef<Record<string, Check>>({});
  const targetsRef = useRef<Record<string, string[]>>({});
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const stateOf = useCallback(
    (activityId: string): Arrangement =>
      states[activityId] ?? freshState((targetsOf[activityId] ?? []).length),
    [states, targetsOf],
  );

  const register = useCallback(
    (activityId: string, targetIds: string[], check: Check) => {
      checks.current[activityId] = check;
      const prev = targetsRef.current[activityId];
      if (
        prev &&
        prev.length === targetIds.length &&
        prev.every((id, i) => id === targetIds[i])
      ) {
        return;
      }
      // A different set of targets starts the activity over.
      targetsRef.current = { ...targetsRef.current, [activityId]: targetIds };
      setTargetsOf(targetsRef.current);
      setStates((s) => ({ ...s, [activityId]: freshState(targetIds.length) }));
    },
    [],
  );

  const patch = (activityId: string, next: Partial<Arrangement>) =>
    setStates((all) => ({
      ...all,
      [activityId]: { ...stateOf(activityId), ...next },
    }));

  const isLocked = (arr: Arrangement) =>
    arr.status.kind === "correct" || arr.status.kind === "checking";

  /** Every change of the arrangement clears a previous wrong/failed message. */
  const rearranged = (arr: Arrangement): Partial<Arrangement> => ({
    selected: null,
    failed: false,
    status: arr.status.kind === "wrong" ? { kind: "idle" } : arr.status,
  });

  const select = (activityId: string, itemId: string) => {
    const arr = stateOf(activityId);
    if (isLocked(arr)) return;
    const next = arr.selected === itemId ? null : itemId;
    patch(activityId, { selected: next });
    if (next) {
      setAnnouncement(
        t("pageBlocks.linkedDragDropItemSelected", {
          word: labels[itemId] ?? "",
        }),
      );
    }
  };

  /** Changes an instant activity from its latest state: several checks can be in flight at once. */
  const update = (
    activityId: string,
    next: (arr: Arrangement) => Partial<Arrangement>,
  ) =>
    setStates((all) => {
      const arr = all[activityId];
      if (!arr) return all;
      statesRef.current = { ...all, [activityId]: { ...arr, ...next(arr) } };
      return statesRef.current;
    });

  /** Takes `itemId` out of target `index`, if it is still there and not right. */
  const release = (arr: Arrangement, index: number, itemId: string) => {
    if (arr.placements[index] !== itemId || arr.marks[index]) return {};
    const { [index]: _released, ...marks } = arr.marks;
    void _released;
    return { placements: removeFromBlank(arr.placements, index), marks };
  };

  const placeInstant = async (
    activityId: string,
    index: number,
    itemId: string,
  ) => {
    const arr = stateOf(activityId);
    const check = checks.current[activityId];
    const isRight = (i: number) => i >= 0 && arr.marks[i] === true;
    if (
      !check ||
      isRight(index) ||
      isRight(arr.placements.indexOf(itemId)) ||
      (arr.placements[index] === itemId && arr.marks[index] === undefined)
    ) {
      return;
    }
    const placements = placeChip(arr.placements, index, itemId, false);
    // A mark belongs to the item it was given for.
    const marks = Object.fromEntries(
      Object.entries(arr.marks).filter(
        ([i]) => Number(i) !== index && placements[+i] === arr.placements[+i],
      ),
    );
    patch(activityId, {
      placements,
      marks,
      selected: null,
      failed: false,
      status: { kind: "idle" },
    });
    const clip = clips[itemId];
    if (clip) audio?.prepare(clip);
    try {
      // Wrong items still on show are not part of the answer.
      const result = await check(
        placements.map((id, i) => (marks[i] === false ? null : id)),
      );
      const now = statesRef.current[activityId];
      if (now?.placements[index] !== itemId) return; // moved meanwhile
      const right = result.correct || (result.results?.[index] ?? false);
      if (right && clip) audio?.play(itemId, clip);
      update(activityId, (s) => {
        if (s.placements[index] !== itemId) return {};
        if (result.correct) {
          return {
            marks: Object.fromEntries(s.placements.map((_, i) => [i, true])),
            selected: null,
            status: { kind: "correct", explanation: result.explanation },
          };
        }
        return {
          marks: { ...s.marks, [index]: right },
          status: right ? s.status : { kind: "wrong" },
        };
      });
      if (right) {
        setAnnouncement(t("pageBlocks.linkedDragDropCorrect"));
        return;
      }
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        update(activityId, (s) => {
          if (s.marks[index] !== false) return {};
          const next = release(s, index, itemId);
          const stillWrong = Object.values(next.marks ?? s.marks).includes(
            false,
          );
          return {
            ...next,
            ...(s.status.kind === "wrong" &&
              !stillWrong && { status: { kind: "idle" } as const }),
          };
        });
      }, WRONG_ITEM_MS);
      timers.current.add(timer);
    } catch (e) {
      update(activityId, (s) => ({
        ...release(s, index, itemId),
        failed: true,
        stale: isActivityGone(e),
      }));
    }
  };

  const place = (activityId: string, targetId: string, itemId: string) => {
    const arr = stateOf(activityId);
    const index = (targetsOf[activityId] ?? []).indexOf(targetId);
    if (isLocked(arr) || index < 0) return;
    if (instantIds.has(activityId)) {
      void placeInstant(activityId, index, itemId);
      return;
    }
    patch(activityId, {
      ...rearranged(arr),
      placements: placeChip(arr.placements, index, itemId, false),
    });
    setAnnouncement(
      t("pageBlocks.linkedDragDropPlaced", {
        word: labels[itemId] ?? "",
        n: index + 1,
      }),
    );
  };

  const activate = (activityId: string, targetId: string) => {
    const arr = stateOf(activityId);
    const index = (targetsOf[activityId] ?? []).indexOf(targetId);
    if (isLocked(arr) || index < 0) return;
    if (arr.selected) {
      place(activityId, targetId, arr.selected);
    } else if (arr.placements[index] !== null && !instantIds.has(activityId)) {
      patch(activityId, {
        ...rearranged(arr),
        placements: removeFromBlank(arr.placements, index),
      });
      setAnnouncement(t("pageBlocks.linkedDragDropRemoved", { n: index + 1 }));
    }
  };

  const runCheck = async (activityId: string) => {
    const arr = stateOf(activityId);
    const check = checks.current[activityId];
    if (isLocked(arr) || !check || !isComplete(arr.placements)) return;
    patch(activityId, { status: { kind: "checking" }, failed: false });
    try {
      const result = await check(arr.placements);
      patch(activityId, {
        status: result.correct
          ? { kind: "correct", explanation: result.explanation }
          : { kind: "wrong" },
        failed: false,
      });
    } catch (e) {
      patch(activityId, {
        status: arr.status,
        failed: true,
        stale: isActivityGone(e),
      });
    }
  };

  const onDragStart = ({ active }: DragStartEvent) =>
    setDragging(
      (active.data.current as { content?: ButtonBlockContent } | undefined)
        ?.content ?? null,
    );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    const from = active.data.current as
      | { activityId?: string; itemId?: string }
      | undefined;
    const to = over?.data.current as
      | { activityId?: string; targetId?: string }
      | undefined;
    if (
      from?.activityId &&
      from.itemId &&
      to?.activityId === from.activityId &&
      to.targetId
    ) {
      place(from.activityId, to.targetId, from.itemId);
    }
  };

  // Rebuilt on every render on purpose: the actions close over the current state.
  const value: ContextValue = {
    instantIds,
    labels,
    targetsOf,
    states,
    register,
    select,
    activate,
    place,
    runCheck,
  };

  return (
    <LinkedContext.Provider value={value}>
      <DndContext
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
        accessibility={{
          screenReaderInstructions: {
            draggable: t("pageBlocks.linkedDragDropHelp"),
          },
          announcements: {
            onDragStart: () => undefined,
            onDragMove: () => undefined,
            onDragOver: () => undefined,
            onDragEnd: () => undefined,
            onDragCancel: () => undefined,
          },
        }}
      >
        {children}
        {/* While an item is dragged the cursor is a closed hand everywhere, whatever it passes
          over (buttons and other elements would otherwise set their own cursor). */}
        {dragging && <style>{"*{cursor:grabbing!important}"}</style>}
        {/* Spec 085: inside a slide the page is scaled with a CSS transform, and a `fixed` overlay
          inside a transformed ancestor is positioned against that ancestor, not the screen. So there
          the overlay is portaled to <body> and its content scaled to the slide's size. */}
        {inSlide && typeof document !== "undefined" ? (
          createPortal(
            <DragOverlay dropAnimation={null}>
              {dragging ? (
                <div
                  className="cursor-grabbing"
                  style={{
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }}
                >
                  <ButtonBlockView content={dragging} bare pill />
                </div>
              ) : null}
            </DragOverlay>,
            document.body,
          )
        ) : (
          <DragOverlay dropAnimation={null}>
            {dragging ? (
              <div className="cursor-grabbing">
                <ButtonBlockView content={dragging} bare pill />
              </div>
            ) : null}
          </DragOverlay>
        )}
      </DndContext>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </LinkedContext.Provider>
  );
}

/** The provider's value, or `null` outside a LinkedDragDropProvider (the builder). */
export function useLinkedDragDropContext() {
  return useContext(LinkedContext);
}

/** The activity block: state of one activity plus Comprobar. `null` outside a provider. */
export function useLinkedActivity(
  activityId: string,
  targetIds: string[],
  check: Check,
) {
  const ctx = useContext(LinkedContext);
  const key = targetIds.join(",");
  const register = ctx?.register;
  const checkRef = useRef(check);
  checkRef.current = check;
  // Tells the provider which targets (in order) this activity has; it bails out when nothing changed.
  useEffect(() => {
    register?.(activityId, targetIds, (p) => checkRef.current(p));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register, activityId, key]);
  if (!ctx) return null;
  const arr =
    ctx.states[activityId] ??
    freshState((ctx.targetsOf[activityId] ?? []).length);
  return {
    status: arr.status,
    failed: arr.failed,
    stale: arr.stale ?? false,
    complete: isComplete(arr.placements),
    locked: arr.status.kind === "correct" || arr.status.kind === "checking",
    runCheck: () => ctx.runCheck(activityId),
  };
}

/** One linked button: is it selected / already placed, plus the click that selects it. */
export function useLinkedItem(activityId: string, itemId: string) {
  const ctx = useContext(LinkedContext);
  if (!ctx) return null;
  const arr = ctx.states[activityId];
  const at = arr?.placements.indexOf(itemId) ?? -1;
  return {
    selected: arr?.selected === itemId,
    placed: at >= 0,
    locked:
      arr?.status.kind === "correct" ||
      arr?.status.kind === "checking" ||
      arr?.marks[at] === true,
    /** Its clip plays when it is placed right, so it shows no sound icon. */
    instant: ctx.instantIds.has(activityId),
    toggle: () => ctx.select(activityId, itemId),
  };
}

/** One linked text box: its position, the item sitting in it and the click that fills/empties it. */
export function useLinkedTarget(activityId: string, targetId: string) {
  const ctx = useContext(LinkedContext);
  if (!ctx) return null;
  const index = (ctx.targetsOf[activityId] ?? []).indexOf(targetId);
  const arr = ctx.states[activityId];
  const placed = index >= 0 ? (arr?.placements[index] ?? null) : null;
  return {
    index,
    itemLabel: placed ? (ctx.labels[placed] ?? "") : null,
    armed: arr?.selected != null,
    correct: arr?.status.kind === "correct" || arr?.marks[index] === true,
    wrong: arr?.marks[index] === false,
    locked:
      arr?.status.kind === "correct" ||
      arr?.status.kind === "checking" ||
      arr?.marks[index] === true,
    activate: () => ctx.activate(activityId, targetId),
  };
}
