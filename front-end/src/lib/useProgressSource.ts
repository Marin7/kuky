// Spec 096: the one progress source the course, unit and lesson pages use, whether the visitor is
// signed in or not. Signed in → the account's progress on the server (spec 078, unchanged).
// Signed out → progress kept in this browser, derived against the public course outline.
// Browser storage unusable → no progress at all, exactly as signed-out visitors had before.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSignedIn } from "@/lib/useSignedIn";
import {
  getCourseOutline,
  getCourseProgress,
  getLessonProgress,
  getPublicCourseOutline,
  getUnitProgress,
  markPageCompleted,
  type CourseOutline,
  type CourseProgress,
  type PublicCourseOutline,
  type UnitProgress,
} from "@/lib/progress";
import {
  addGuestCompletion,
  isGuestStorageUsable,
  readGuestCompletions,
} from "@/lib/guestProgressStore";
import { carryOverGuestProgress } from "@/lib/guestProgressSync";
import {
  deriveCourseProgress,
  deriveOutline,
  deriveUnitProgress,
} from "@/lib/guestProgress";

/**
 * - `unknown`: not decided yet (auth or storage check pending, or guest pages being carried into
 *   the account) — show no progress, so nothing flashes;
 * - `account`: signed in, server progress;
 * - `guest`: signed out, progress in this browser;
 * - `off`: signed out and the browser cannot store anything — today's signed-out experience.
 */
export type ProgressMode = "unknown" | "account" | "guest" | "off";

export function useProgressSource(): ProgressMode {
  const signedIn = useSignedIn();
  const [mode, setMode] = useState<ProgressMode>("unknown");
  useEffect(() => {
    if (signedIn === "unknown") {
      setMode("unknown");
      return;
    }
    if (signedIn === "signedOut") {
      setMode(isGuestStorageUsable() ? "guest" : "off");
      return;
    }
    // Signed in: pages completed here as a guest reach the account before its progress is read.
    // The upload never rejects and gives up after a few seconds, so this always settles.
    let alive = true;
    setMode("unknown");
    void carryOverGuestProgress().then(() => {
      if (alive) setMode("account");
    });
    return () => {
      alive = false;
    };
  }, [signedIn]);
  return mode;
}

function storedIds(): ReadonlySet<string> {
  return new Set(readGuestCompletions()?.keys() ?? []);
}

/**
 * Course header and unit cards. `unitIds` is the course page's own unit list (guests need it to
 * show units without published pages). `null` while unknown, when there is no progress, or on error.
 */
export function useCourseProgress(
  courseId: string,
  unitIds: readonly string[] | undefined,
): CourseProgress | null {
  const mode = useProgressSource();
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const unitKey = unitIds?.join(",");
  useEffect(() => {
    setProgress(null);
    let alive = true;
    const load: Promise<CourseProgress> | null =
      mode === "account"
        ? getCourseProgress(courseId)
        : mode === "guest" && unitIds
          ? getPublicCourseOutline(courseId).then((o) =>
              deriveCourseProgress(o, storedIds(), unitIds),
            )
          : null;
    load
      ?.then((p) => {
        if (alive) setProgress(p);
      })
      .catch(() => {
        // No progress shown; the course page itself still works.
      });
    return () => {
      alive = false;
    };
    // unitKey stands for unitIds' content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, mode, unitKey]);
  return progress;
}

/** Lesson cards of a unit page; `courseId`/`lessonIds` come with the unit's data (guests need them). */
export function useUnitProgress(
  unitId: string,
  courseId: string | undefined,
  lessonIds: readonly string[] | undefined,
): UnitProgress | null {
  const mode = useProgressSource();
  const [progress, setProgress] = useState<UnitProgress | null>(null);
  const lessonKey = lessonIds?.join(",");
  useEffect(() => {
    setProgress(null);
    let alive = true;
    const load: Promise<UnitProgress> | null =
      mode === "account"
        ? getUnitProgress(unitId)
        : mode === "guest" && courseId && lessonIds
          ? getPublicCourseOutline(courseId).then((o) =>
              deriveUnitProgress(o, storedIds(), unitId, lessonIds),
            )
          : null;
    load
      ?.then((p) => {
        if (alive) setProgress(p);
      })
      .catch(() => {
        // No progress shown; the unit page itself still works.
      });
    return () => {
      alive = false;
    };
    // lessonKey stands for lessonIds' content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitId, courseId, mode, lessonKey]);
  return progress;
}

export interface LessonProgressSource {
  mode: ProgressMode;
  /** Completed page ids (for a guest: every page completed in this browser). */
  completedIds: ReadonlySet<string>;
  /** The whole course with completions, for the outline beside the page; null until loaded. */
  outline: CourseOutline | null;
  /**
   * Records the page as completed. Signed in: on the server, rejecting on failure so Continuar
   * can show the error. Guest: in this browser; never rejects (a refused write is just not kept).
   */
  markCompleted: (pageId: string) => Promise<void>;
}

/** Everything the lesson page needs: completed pages, the course outline and recording a page. */
export function useLessonProgress(
  lessonId: string,
  courseId: string | undefined,
): LessonProgressSource {
  const mode = useProgressSource();

  // Signed in (spec 078): completed pages of this lesson, and the course outline, refetched on
  // every lesson change so pages completed in the previous lesson show; the old one stays meanwhile.
  const [accountIds, setAccountIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [accountOutline, setAccountOutline] = useState<CourseOutline | null>(
    null,
  );
  useEffect(() => {
    setAccountIds(new Set());
    if (mode !== "account") return;
    let alive = true;
    getLessonProgress(lessonId)
      .then((p) => {
        if (alive) setAccountIds(new Set(p.completedPageIds));
      })
      .catch(() => {
        // Without progress the page still works; it just shows no completed marks.
      });
    return () => {
      alive = false;
    };
  }, [lessonId, mode]);
  useEffect(() => {
    if (mode !== "account" || !courseId) {
      setAccountOutline(null);
      return;
    }
    let alive = true;
    getCourseOutline(courseId)
      .then((o) => {
        if (alive) setAccountOutline(o);
      })
      .catch(() => {
        // Without the outline the lesson still works; the left column just stays empty.
      });
    return () => {
      alive = false;
    };
  }, [courseId, lessonId, mode]);

  // Guest: the pages stored in this browser and the public structure of the course.
  const [guestIds, setGuestIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [publicOutline, setPublicOutline] =
    useState<PublicCourseOutline | null>(null);
  useEffect(() => {
    setGuestIds(mode === "guest" ? storedIds() : new Set());
  }, [lessonId, mode]);
  useEffect(() => {
    if (mode !== "guest" || !courseId) {
      setPublicOutline(null);
      return;
    }
    let alive = true;
    getPublicCourseOutline(courseId)
      .then((o) => {
        if (alive) setPublicOutline(o);
      })
      .catch(() => {
        // Without the outline the lesson still works; the left column just stays empty.
      });
    return () => {
      alive = false;
    };
  }, [courseId, mode]);
  const guestOutline = useMemo(
    () => (publicOutline ? deriveOutline(publicOutline, guestIds) : null),
    [publicOutline, guestIds],
  );

  const markCompleted = useCallback(
    async (pageId: string) => {
      if (mode === "account") {
        await markPageCompleted(pageId);
        setAccountIds((prev) => new Set(prev).add(pageId));
      } else if (mode === "guest") {
        addGuestCompletion(pageId);
        setGuestIds(storedIds());
      }
    },
    [mode],
  );

  return mode === "guest"
    ? { mode, completedIds: guestIds, outline: guestOutline, markCompleted }
    : {
        mode,
        completedIds: accountIds,
        outline: mode === "account" ? accountOutline : null,
        markCompleted,
      };
}
