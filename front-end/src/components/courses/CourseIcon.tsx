import { courseIcon, type Course } from "@/lib/courses";
import { cn } from "@/lib/utils";

/** A course's built-in icon at a fixed, undistorted size. */
export function CourseIcon({
  course,
  className,
}: {
  course: Pick<Course, "id" | "name">;
  className?: string;
}) {
  const src = courseIcon(course.id);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={course.name}
      className={cn("h-12 w-12 shrink-0 object-contain", className)}
    />
  );
}
