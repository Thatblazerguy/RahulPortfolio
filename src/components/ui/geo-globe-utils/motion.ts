import * as React from "react";

/** A damped spring's moving part. */
export interface Spring {
  position: number;
  velocity: number;
}

/**
 * Advances a spring toward `target`. `damping` is the damping ratio (1 = critical). Sub-stepped so a long frame
 * never explodes.
 */
export function springStep(spring: Spring, target: number, delta: number, stiffness: number, damping: number) {
  const omega = Math.sqrt(stiffness);
  const friction = 2 * damping * omega;
  let remaining = Math.min(delta, 0.1);
  while (remaining > 0) {
    const dt = Math.min(remaining, 1 / 120);
    const acceleration = -stiffness * (spring.position - target) - friction * spring.velocity;
    spring.velocity += acceleration * dt;
    spring.position += spring.velocity * dt;
    remaining -= dt;
  }
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(REDUCED_QUERY).matches;
}

export function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(REDUCED_QUERY);
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** A ref whose value is created on first read (in an effect or handler), never during render. */
export function useLazyRef<T>(create: () => T): { readonly current: T } {
  const [box] = React.useState(() => {
    let value: T | undefined;
    let made = false;
    return {
      get current() {
        if (!made) {
          value = create();
          made = true;
        }
        return value as T;
      },
    };
  });
  return box;
}

/**
 * A requestAnimationFrame loop that runs only while there is something to animate. `step(time, delta)` returns
 * whether it wants another frame; `kick()` wakes it. Delta is in seconds, capped at 1/20 s.
 */
export function useAnimationLoop(
  elementRef: React.RefObject<HTMLElement | null>,
  step: (time: number, delta: number) => boolean,
) {
  const stepRef = React.useRef(step);
  React.useEffect(() => {
    stepRef.current = step;
  });
  const [loop] = React.useState(() => {
    let frame = 0;
    let last = 0;
    let alive = true;
    const tick = (time: number) => {
      frame = 0;
      const delta = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
      last = time;
      if (!alive) return;
      const element = elementRef.current;
      if (element && !element.isConnected) return;
      if (stepRef.current(time, delta)) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    return {
      kick() {
        if (!alive || frame || typeof window === "undefined") return;
        frame = requestAnimationFrame(tick);
      },
      stop() {
        alive = false;
        cancelAnimationFrame(frame);
        frame = 0;
      },
      start() {
        alive = true;
      },
    };
  });
  React.useEffect(() => {
    loop.start();
    loop.kick();
    return () => loop.stop();
  }, [loop]);
  return loop;
}

/** Whether the element is within `rootMargin` of the viewport. */
export function useInView(ref: React.RefObject<Element | null>, rootMargin = "0px") {
  const [inView, setInView] = React.useState(false);
  React.useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);
  return inView;
}

/** setInterval with the latest callback; paused while `enabled` is false. */
export function useInterval(callback: () => void, ms: number, enabled = true) {
  const callbackRef = React.useRef(callback);
  React.useEffect(() => {
    callbackRef.current = callback;
  });
  React.useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => callbackRef.current(), ms);
    return () => window.clearInterval(id);
  }, [ms, enabled]);
}
