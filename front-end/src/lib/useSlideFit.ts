import {
  useEffect,
  useLayoutEffect,
  useState,
  type DependencyList,
  type RefObject,
} from "react";
import { fitsAsSlide } from "@/lib/slide";

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Vertical space around the slide that is not part of the top chrome or the bottom bar: the column's
 * top padding (`pt-3`), the slide's top margin (`mt-3`) and the bar's top margin (`mt-3`).
 */
export const SLIDE_STAGE_GAP_Y = 36;

export interface SlideFitRefs {
  /** The page column (its content width, without padding, is the slide's available width). */
  column: RefObject<HTMLElement | null>;
  /** Everything above the slide: lesson title line and page pills. */
  top: RefObject<HTMLElement | null>;
  /** The bottom navigation bar. */
  bottom: RefObject<HTMLElement | null>;
}

/**
 * Spec 085, FR-012: whether a slide page is shown as a slide (true) or falls back to the scrolling page
 * (false) because the slide would be shown below 60 % of its design size (phones, phones held
 * sideways, small windows).
 *
 * Every input exists — with the same size — in both modes (the column keeps its width, the top chrome
 * and the bottom bar are rendered either way), so switching mode cannot change the answer: no
 * flip-flopping. Re-evaluated before paint, on resize/rotation and whenever one of the elements
 * changes size. False while disabled, before the first measurement and without ResizeObserver.
 * `deps` re-attach the observers when the measured elements may have been replaced (e.g. another
 * bottom bar after signing in).
 */
export function useSlideFit(
  enabled: boolean,
  refs: SlideFitRefs,
  deps: DependencyList = [],
): boolean {
  const [fits, setFits] = useState(false);

  useIsoLayoutEffect(() => {
    if (!enabled || typeof ResizeObserver === "undefined") {
      setFits(false);
      return;
    }
    const evaluate = () => {
      const column = refs.column.current;
      if (!column) return;
      const style = getComputedStyle(column);
      const width =
        column.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      const height =
        window.innerHeight -
        (refs.top.current?.offsetHeight ?? 0) -
        (refs.bottom.current?.offsetHeight ?? 0) -
        SLIDE_STAGE_GAP_Y;
      setFits(fitsAsSlide(width, height));
    };
    evaluate();
    const observer = new ResizeObserver(evaluate);
    for (const el of [
      refs.column.current,
      refs.top.current,
      refs.bottom.current,
    ]) {
      if (el) observer.observe(el);
    }
    window.addEventListener("resize", evaluate);
    window.addEventListener("orientationchange", evaluate);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", evaluate);
      window.removeEventListener("orientationchange", evaluate);
    };
  }, [enabled, ...deps]);

  return enabled && fits;
}
