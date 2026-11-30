import type { InstallationConfig, Vec3 } from './config';

/**
 * Per-frame choreography state. The landing page's narrative stage (0 → 11,
 * from `data-stage` sections) is damped here and mapped onto the scene.
 * Nothing in this file causes React renders.
 *
 *  0 hero start · 1 hero end · 1.8 About (the hero steps aside as it scrolls in)
 *  1.8 → 5 project wheel (one section, data-stage-span="3.2"); its exhibits follow `ex`
 *  6 Journey: UAE · 7 Journey: the move · 8 Journey: Bengaluru
 *  9 Toolkit / awards · 10 Experience · 11 Contact finale
 */
export type Rig = {
  stage: number;
  progress: number; // hero portion: clamp(stage, 0, 1)
  time: number;
  pointer: { x: number; y: number };
  spread: number;
  gap: number;
  depth: number;
  twist: number;
  refraction: number;
  frost: number;
  opacity: number;
  dx: number;
  cam: Vec3;
  /** 0..1 presence of the hero installation (ball, car, sheets). */
  hero: number;
  /** 0..1 presence of the glass fins; 0 skips the refraction pass entirely. */
  glass: number;
  /** Damped exhibit position, driven by the project wheel's scroll (not the page stage):
      ~2 Meeting Scribe (→3 documentation assembled), 4 F1 Principal, 5 Cricket PI. */
  ex: number;
  /** 0..1 presence of the projects chapter: exhibits only show while it is on screen. */
  chapter: number;
  /** The DOM object slot mapped onto the z = 0 plane (see CameraRig): centre and size in world units. */
  slot: { on: boolean; x: number; y: number; w: number; h: number };
};

/**
 * Fitting box for the project objects, in their local units, including orbit
 * rings, panels, markers and contact shadows: every object is scaled so this
 * box fits the slot, and shifted by its own visual centre so all three sit on
 * the same axis as the card and screenshot.
 */
export const EXHIBIT_FIT = {
  scribe: { w: 3.5, h: 2.8, cy: -0.18 },
  f1: { w: 3.85, h: 2.6, cy: 0.38 },
  cricket: { w: 3.0, h: 2.95, cy: 0.1 },
  tripwise: { w: 3.75, h: 2.5, cy: 0.35 },
  venture: { w: 3.7, h: 2.7, cy: 0.05 },
};
export type ExhibitKey = keyof typeof EXHIBIT_FIT;

/** Scale and centre for one object fitted into the slot. */
export function fitSlot(r: Rig, key: ExhibitKey) {
  const f = EXHIBIT_FIT[key];
  const s = Math.min(r.slot.w / f.w, r.slot.h / f.h);
  return { s, x: r.slot.x, y: r.slot.y - f.cy * s };
}

export const makeRig = (): Rig => ({
  stage: 0,
  progress: 0,
  time: 0,
  pointer: { x: 0, y: 0 },
  spread: 1,
  gap: 0,
  depth: 0,
  twist: 0,
  refraction: 1,
  frost: 0,
  opacity: 1,
  dx: 0,
  cam: [0, 0, 10],
  hero: 1,
  glass: 1,
  ex: 1.2,
  chapter: 0,
  slot: { on: false, x: 0, y: 0, w: 0, h: 0 },
});

type Key = { spread: number; gap: number; depth: number; twist: number; refraction: number; frost: number; opacity: number; dx: number; dz: number; t: number };

const EXHIBIT: Key = { spread: 1.5, gap: 0.8, depth: 0.6, twist: 0.4, refraction: 1, frost: 0, opacity: 1, dx: 0, dz: 0, t: 1 };
/** Project wheel: glass parts and the hero steps aside so the exhibits sit beside the wheel. */
const PROJECTS: Key = { ...EXHIBIT };
const QUIET: Key = { spread: 1.3, gap: 0.2, depth: 0.2, twist: 0.08, refraction: 0.8, frost: 0.6, opacity: 0.13, dx: 0.6, dz: 2.6, t: 1 };

const KEYS: Key[] = [
  { spread: 1, gap: 0, depth: 0.02, twist: 0.02, refraction: 1, frost: 0, opacity: 1, dx: 0, dz: 0, t: 0 },
  { spread: 1.28, gap: 0.42, depth: 0.5, twist: 0.32, refraction: 1.12, frost: 0, opacity: 1, dx: 0, dz: 0, t: 1 },
  PROJECTS,
  PROJECTS,
  PROJECTS,
  PROJECTS,
  EXHIBIT,
  EXHIBIT,
  EXHIBIT,
  QUIET,
  QUIET,
  { spread: 0.96, gap: 0.02, depth: 0.08, twist: 0.04, refraction: 1.1, frost: 0.04, opacity: 1, dx: -0.35, dz: 0.6, t: 0.4 },
];

export const STAGE_MAX = KEYS.length - 1;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Trapezoid window: 0 before a, rises to 1 at b, holds until c, falls to 0 at d. */
export function win(s: number, a: number, b: number, c: number, d: number) {
  if (s <= a || s >= d) return 0;
  if (s < b) return smooth((s - a) / (b - a));
  if (s <= c) return 1;
  return 1 - smooth((s - c) / (d - c));
}

/** Presence of each exhibit for a given stage. Shared by every scene so timings stay in one place. */
export const weights = {
  globe: (s: number) => win(s, 5.35, 6.0, 8.25, 8.9),
  route: (s: number) => smooth((s - 6.1) / 0.8),
  /* Exhibits: read with `r.ex` (wheel-driven), not the page stage. */
  scribe: (s: number) => win(s, 1.2, 2.0, 3.25, 3.7),
  scribeDocs: (s: number) => smooth(s - 2.05),
  f1: (s: number) => win(s, 3.5, 4.0, 4.4, 4.9),
  cricket: (s: number) => win(s, 4.4, 5.0, 5.4, 5.9),
  tripwise: (s: number) => win(s, 5.5, 6.0, 6.4, 6.9),
  venture: (s: number) => win(s, 6.5, 7.0, 7.45, 7.95),
  /** The thread that turns sound into circuit into data. */
  line: (s: number) => win(s, 1.5, 2.3, 5.35, 5.85),
};

export function applyStage(r: Rig, cfg: InstallationConfig) {
  const s = Math.min(Math.max(r.stage, 0), STAGE_MAX);
  const i = Math.min(Math.floor(s), KEYS.length - 2);
  const t = smooth(s - i);
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const k = (key: keyof Key) => lerp(a[key], b[key], t);
  r.progress = clamp01(r.stage);
  r.spread = k('spread');
  r.gap = k('gap');
  r.depth = k('depth');
  r.twist = k('twist');
  r.refraction = k('refraction');
  r.frost = k('frost');
  r.opacity = k('opacity');
  r.dx = k('dx');
  // Hero installation: steps aside for the projects and journey, returns for the finale.
  r.hero = 1 - smooth((s - 1.05) / 0.8) + smooth((s - 9.1) / 0.9);
  r.glass = 1 - smooth((s - 1.1) / 0.75) + smooth((s - 8.9) / 0.9);
  // Arrival follows the page stage; departure follows the wheel itself (CameraRig multiplies in wheelOut).
  r.chapter = smooth((s - 1.15) / 0.55);
  const pathT = k('t');
  const dz = k('dz');
  const { from, to } = cfg.camera;
  for (let j = 0; j < 3; j++) r.cam[j] = lerp(from[j], to[j], pathT);
  r.cam[2] += dz;
}
