import { useEffect, useRef, useState } from "react";

/**
 * Seconds left until `deadline` (an absolute `Date.now()` time), or null without a deadline.
 * Always computed from the deadline, so the time keeps running in a background tab (where
 * intervals are throttled); `onExpire` is called once when it reaches 0.
 */
export function useCountdown(
  deadline: number | null,
  onExpire: () => void,
): number | null {
  const [now, setNow] = useState(() => Date.now());
  const expire = useRef(onExpire);

  useEffect(() => {
    expire.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (deadline === null) return;
    let fired = false;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (!fired && n >= deadline) {
        fired = true;
        expire.current();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);

  if (deadline === null) return null;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** `m:ss` for a number of seconds. */
export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
