/**
 * A tiny mutable store shared between the DOM (GSAP ScrollTrigger) and the
 * WebGL scenes. Mutated directly — never triggers React renders.
 */

export const sceneStore = {
  /** Continuous narrative position of the landing page: 0 → 6. */
  stage: 0,
  /** Exhibit position set by the project wheel's scroll (see rig.ts `ex`). */
  exhibit: 1.2,
  /** Where the project objects go: the wheel section's object slot, as viewport
      fractions (centre x/y, width/height). `on` is false when there is no slot (phones). */
  /** 1 while the project wheel is pinned, → 0 as it scrolls away (the objects leave with it). */
  wheelOut: 1,
  slot: { on: false, x: 0.8, y: 0.5, w: 0.2, h: 0.5 },
  /** Index of the project currently in the active scroll region (-1 = none). */
  activeProject: -1,
  /** Accent colour for the active project (hex). */
  accent: '#548BFF',
  /** Normalised pointer, -1..1 */
  pointer: { x: 0, y: 0 },
  /** Whether the visitor prefers reduced motion. */
  reducedMotion: false,
  /** Bumped to make the rig jump straight to the page's stage instead of easing there
      (after a long nav jump, so the scene doesn't fly through every chapter in between). */
  snap: 0,
};

export type SceneStore = typeof sceneStore;

const stageListeners = new Set<() => void>();

/** Set the narrative stage and tell listeners (the canvas wakes from idle on this). */
export function setStage(stage: number) {
  sceneStore.stage = stage;
  stageListeners.forEach((fn) => fn());
}

/** Jump the scene to the current stage on its next frame (and wake an idle canvas). */
export function snapScene() {
  sceneStore.snap += 1;
  setStage(sceneStore.stage);
  // DOM pieces that ease on their own (the project wheel) settle too
  window.dispatchEvent(new Event('portfolio:snap'));
}

/** Subscribe to stage changes; returns the unsubscribe. */
export function onStage(fn: () => void) {
  stageListeners.add(fn);
  return () => {
    stageListeners.delete(fn);
  };
}
