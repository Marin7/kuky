import { createContext, useContext } from "react";

/**
 * Spec 085: whether the blocks below are drawn inside a scaled slide, and at what total visual scale
 * (stage scale × content shrink). Outside a slide the default `{ inSlide: false, scale: 1 }` applies,
 * so consumers behave exactly as before.
 */
export interface SlideScale {
  inSlide: boolean;
  scale: number;
}

export const SlideScaleContext = createContext<SlideScale>({
  inSlide: false,
  scale: 1,
});

export function useSlideScale(): SlideScale {
  return useContext(SlideScaleContext);
}
