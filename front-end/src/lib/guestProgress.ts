// Spec 096: a signed-out visitor's course progress, derived from the public course outline and
// the pages completed in this browser. Pure functions producing the same shapes the account's
// progress endpoints return, so the progress components render both alike. Only pages present in
// the outline (existing and published) ever count; stale stored ids are ignored.
import type {
  CourseOutline,
  CourseProgress,
  ProgressCount,
  PublicCourseOutline,
  UnitProgress,
} from "@/lib/progress";

/** The outline with each page marked completed or not, and page counts per unit and lesson. */
export function deriveOutline(
  outline: PublicCourseOutline,
  completed: ReadonlySet<string>,
): CourseOutline {
  const units = outline.units.map((unit) => {
    const lessons = unit.lessons.map((lesson) => {
      const pages = lesson.pages.map((p) => ({
        pageId: p.pageId,
        title: p.title,
        completed: completed.has(p.pageId),
      }));
      return {
        lessonId: lesson.lessonId,
        title: lesson.title,
        kind: lesson.kind,
        completedPages: pages.filter((p) => p.completed).length,
        totalPages: pages.length,
        pages,
      };
    });
    return {
      unitId: unit.unitId,
      title: unit.title,
      ...sum(lessons),
      lessons,
    };
  });
  return {
    courseId: outline.courseId,
    courseName: outline.courseName,
    ...sum(units),
    units,
  };
}

function sum(items: ProgressCount[]): ProgressCount {
  return {
    completedPages: items.reduce((n, i) => n + i.completedPages, 0),
    totalPages: items.reduce((n, i) => n + i.totalPages, 0),
  };
}

/**
 * Course header and unit cards. One entry per id of `unitIds` (the course page's own list, in its
 * order); units without published pages are not in the outline and get `{0, 0}` ("no content").
 */
export function deriveCourseProgress(
  outline: PublicCourseOutline,
  completed: ReadonlySet<string>,
  unitIds: readonly string[],
): CourseProgress {
  const derived = deriveOutline(outline, completed);
  const byId = new Map(derived.units.map((u) => [u.unitId, u]));
  const units = unitIds.map((unitId) => {
    const u = byId.get(unitId);
    return {
      unitId,
      completedPages: u?.completedPages ?? 0,
      totalPages: u?.totalPages ?? 0,
    };
  });
  return { courseId: outline.courseId, ...sum(units), units };
}

/** Lesson cards of a unit page; lessons without published pages get `{0, 0}`. */
export function deriveUnitProgress(
  outline: PublicCourseOutline,
  completed: ReadonlySet<string>,
  unitId: string,
  lessonIds: readonly string[],
): UnitProgress {
  const unit = deriveOutline(outline, completed).units.find(
    (u) => u.unitId === unitId,
  );
  const byId = new Map((unit?.lessons ?? []).map((l) => [l.lessonId, l]));
  const lessons = lessonIds.map((lessonId) => {
    const l = byId.get(lessonId);
    return {
      lessonId,
      completedPages: l?.completedPages ?? 0,
      totalPages: l?.totalPages ?? 0,
    };
  });
  return { unitId, ...sum(lessons), lessons };
}
