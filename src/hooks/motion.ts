import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

/* -------------------------------------------------------------------------- */
/* prefers-reduced-motion                                                      */
/* -------------------------------------------------------------------------- */

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/* -------------------------------------------------------------------------- */
/* In-view                                                                     */
/* -------------------------------------------------------------------------- */

export function useInView(ref: RefObject<Element | null>, { once = false, rootMargin = "0px" } = {}): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) io.disconnect();
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, rootMargin]);
  return inView;
}

/* -------------------------------------------------------------------------- */
/* Shared reveal observer — one IntersectionObserver for every [data-reveal]   */
/* -------------------------------------------------------------------------- */

let revealObserver: IntersectionObserver | null = null;

export function observeReveal(el: HTMLElement): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  revealObserver ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          (e.target as HTMLElement).dataset.reveal = "in";
          revealObserver?.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  // Elements already on screen at mount appear without a jump.
  const rect = el.getBoundingClientRect();
  if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
    el.dataset.reveal = "wait";
    requestAnimationFrame(() => requestAnimationFrame(() => (el.dataset.reveal = "in")));
    return () => {};
  }
  el.dataset.reveal = "wait";
  revealObserver.observe(el);
  return () => revealObserver?.unobserve(el);
}

/* -------------------------------------------------------------------------- */
/* Spotlight — one delegated pointer listener for every .spot element          */
/* -------------------------------------------------------------------------- */

export function useSpotlight() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    let last: PointerEvent | null = null;
    const apply = () => {
      frame = 0;
      if (!last) return;
      const target = (last.target as Element | null)?.closest?.<HTMLElement>(".spot");
      if (!target) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${last.clientX - r.left}px`);
      target.style.setProperty("--my", `${last.clientY - r.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
}

/* -------------------------------------------------------------------------- */
/* Offscreen pausing for SVG/CSS loops                                         */
/* -------------------------------------------------------------------------- */

/** Pauses SMIL + CSS loops inside the element while it is off-screen. */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting;
      el.classList.toggle("is-offscreen", !visible);
      el.querySelectorAll("svg").forEach((svg) => {
        if (visible) svg.unpauseAnimations?.();
        else svg.pauseAnimations?.();
      });
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}
