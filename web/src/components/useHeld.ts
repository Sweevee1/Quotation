import { useEffect, useState } from "react";

/**
 * Keeps the last non-null value around for `ms` after it becomes null, so an exit animation can play before the
 * component is unmounted. `open` is false during that window. Uses setTimeout (never rAF, which a hidden tab skips).
 */
export function useHeld<T>(value: T | null, ms = 160): { held: T | null; open: boolean } {
  const [held, setHeld] = useState<T | null>(value);
  useEffect(() => {
    if (value !== null) {
      setHeld(value);
      return;
    }
    const t = window.setTimeout(() => setHeld(null), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return { held: value ?? held, open: value !== null };
}
