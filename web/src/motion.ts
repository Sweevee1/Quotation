import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation } from "react-router-dom";
import { gsap } from "gsap";

/** All GSAP choreography runs only when the user has not asked for reduced motion. */
const NO_REDUCED_MOTION = "(prefers-reduced-motion: no-preference)";
const EASE = "power3.out";

/** Fade/lift the page's top-level blocks in when the route changes. Cleans up inline styles afterwards so no
 *  transform stays on an ancestor of a fixed-position dialog. */
export function usePageEntrance(ref: RefObject<HTMLElement>): void {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const mm = gsap.matchMedia();
    mm.add(NO_REDUCED_MOTION, () => {
      const targets = root.querySelectorAll(".page > .page-header, .page > .panel, .page > .grid-2, .page > .stack");
      if (targets.length === 0) return;
      gsap.from(targets, {
        opacity: 0,
        y: 8,
        duration: 0.24,
        ease: EASE,
        stagger: 0.05,
        clearProps: "opacity,transform",
      });
    });
    return () => mm.revert();
  }, [pathname, ref]);
}

/** Stagger a freshly loaded list of rows. Capped so a 100-row page never takes more than ~0.3s to settle. */
export function staggerRows(rows: ArrayLike<Element>): void {
  const list = Array.from(rows).slice(0, 30);
  if (list.length === 0) return;
  const mm = gsap.matchMedia();
  mm.add(NO_REDUCED_MOTION, () => {
    gsap.from(list, {
      opacity: 0,
      y: 6,
      duration: 0.2,
      ease: EASE,
      stagger: Math.min(0.02, 0.28 / list.length),
      clearProps: "opacity,transform",
    });
  });
}

/** Glides one absolutely-positioned pill under the active nav item. Instant on first paint and on resize
 *  (breakpoint changes re-measure), animated only when the active item itself changes. */
export function useNavPill(containerRef: RefObject<HTMLElement>, pillRef: RefObject<HTMLElement>, activeKey: string): void {
  const placedRef = useRef(false);
  useLayoutEffect(() => {
    const container = containerRef.current;
    const pill = pillRef.current;
    if (!container || !pill) return;

    const target = () => container.querySelector<HTMLElement>(".nav-item.active");
    const place = (animate: boolean) => {
      const el = target();
      if (!el || el.offsetWidth === 0) {
        gsap.set(pill, { autoAlpha: 0 });
        placedRef.current = false;
        return;
      }
      const to = { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, autoAlpha: 1 };
      if (animate && placedRef.current && window.matchMedia(NO_REDUCED_MOTION).matches) {
        gsap.to(pill, { ...to, duration: 0.26, ease: EASE, overwrite: true });
      } else {
        gsap.set(pill, to);
      }
      placedRef.current = true;
    };

    place(true);
    const ro = new ResizeObserver(() => place(false));
    ro.observe(container);
    return () => {
      ro.disconnect();
      gsap.killTweensOf(pill);
    };
  }, [containerRef, pillRef, activeKey]);
}
