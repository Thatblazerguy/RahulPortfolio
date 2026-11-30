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
};

export type SceneStore = typeof sceneStore;
