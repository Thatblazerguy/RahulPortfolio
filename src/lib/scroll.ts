import { useSyncExternalStore } from 'react';
import { snapScene } from './sceneStore';

/* ── Where a nav click is heading ──────────────────────────────────────────
   While a programmatic scroll is under way, every nav (side nav, phone tab bar,
   chapter rail) shows the destination instead of flickering through each section
   the page passes on the way. Released when the scroll settles or the visitor
   takes over. */
let navTarget: string | null = null;
const targetListeners = new Set<() => void>();
function setNavTarget(id: string | null) {
  if (navTarget === id) return;
  navTarget = id;
  targetListeners.forEach((fn) => fn());
}
const subscribeTarget = (fn: () => void) => {
  targetListeners.add(fn);
  return () => {
    targetListeners.delete(fn);
  };
};
export const getNavTarget = () => navTarget;
/** The section id a nav click is scrolling to, or null when the page is scrolled by hand. */
export function useNavTarget() {
  return useSyncExternalStore(subscribeTarget, getNavTarget, () => null);
}

/* Sections whose content pins (sticky) must land flush with the top, or the first bit
   of scrolling would unpin-then-pin them; the rest keep the page's scroll-padding. */
function landsFlush(el: HTMLElement) {
  const kids = el.querySelectorAll<HTMLElement>(':scope > *, :scope > * > *');
  for (const k of kids) if (getComputedStyle(k).position === 'sticky') return true;
  return false;
}
function targetTop(id: string) {
  if (id === 'top') return 0;
  const el = document.getElementById(id);
  if (!el) return null;
  const pad = landsFlush(el) ? 0 : parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  return Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - pad));
}

/* The 3D installation eases its stage over about a second. After a long jump it would
   still be flying through every chapter in between (old exhibits hanging over the new
   section), so for long jumps the canvas fades out on the way, the scene snaps to the
   destination on arrival, and the canvas fades back in. */
function sceneOut() {
  document.documentElement.dataset.navJump = 'out';
}
function sceneIn() {
  snapScene();
  // two frames: the snapped scene has rendered before it fades back in
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.documentElement.dataset.navJump = 'in';
      window.setTimeout(() => {
        if (document.documentElement.dataset.navJump === 'in') delete document.documentElement.dataset.navJump;
      }, 450);
    }),
  );
}

let cancelRun: (() => void) | null = null;

/**
 * Scroll to a landing-page section: smooth (instant with reduced motion, or when asked),
 * nav highlight locked to the destination, the scene cross-faded on long jumps, focus
 * moved to the section heading for keyboard and screen-reader users.
 */
export function scrollToId(id: string, { instant = false }: { instant?: boolean } = {}) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = targetTop(id);
  if (top === null) return;
  cancelRun?.();

  history.replaceState(null, '', id === 'top' ? '/' : `#${id}`);
  if (id !== 'top') {
    const heading = document.getElementById(id)?.querySelector<HTMLElement>('h2, h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  const jump = instant || reduce;
  const long = Math.abs(top - window.scrollY) > window.innerHeight * 1.5;
  setNavTarget(id);

  if (jump) {
    window.scrollTo({ top, behavior: 'instant' });
    sceneIn();
    requestAnimationFrame(() => setNavTarget(null));
    return;
  }

  if (long) sceneOut();
  window.scrollTo({ top, behavior: 'smooth' });

  // Settle: the browser's scrollend where available, else ~8 still frames. Wheel, touch
  // or keys mean the visitor has taken over: release everything where it is.
  let raf = 0;
  let still = 0;
  let lastY = window.scrollY;
  let retried = false;
  const finish = () => {
    stop();
    // late layout shifts (images, fonts) can move the target while scrolling: one short correction
    const fixed = targetTop(id);
    if (!retried && fixed !== null && Math.abs(fixed - window.scrollY) > 3) {
      retried = true;
      window.scrollTo({ top: fixed, behavior: long ? 'instant' : 'smooth' });
      if (long) settle();
      else watch();
      return;
    }
    settle();
  };
  const settle = () => {
    stop();
    if (long) sceneIn();
    setNavTarget(null);
  };
  const tick = () => {
    const y = window.scrollY;
    still = Math.abs(y - lastY) < 0.5 ? still + 1 : 0;
    lastY = y;
    if (still >= 8) finish();
    else raf = requestAnimationFrame(tick);
  };
  const onEnd = () => finish();
  const takeOver = (e: Event) => {
    if (e.type === 'keydown' && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes((e as KeyboardEvent).key)) return;
    settle();
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('scrollend', onEnd);
    window.removeEventListener('wheel', takeOver);
    window.removeEventListener('touchstart', takeOver);
    window.removeEventListener('keydown', takeOver);
    cancelRun = null;
  };
  const watch = () => {
    still = 0;
    lastY = window.scrollY;
    if ('onscrollend' in window) window.addEventListener('scrollend', onEnd, { once: true });
    raf = requestAnimationFrame(tick);
    window.addEventListener('wheel', takeOver, { passive: true });
    window.addEventListener('touchstart', takeOver, { passive: true });
    window.addEventListener('keydown', takeOver);
    cancelRun = settle;
  };
  watch();
}
