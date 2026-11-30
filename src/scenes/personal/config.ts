/**
 * Every tunable of the personal glass installation lives here.
 * `PersonalGlassInstallation` accepts a partial override of this object.
 */
export type Vec3 = [number, number, number];

export type InstallationConfig = {
  panels: {
    count: number;
    /** min / max width of a fin, world units */
    width: [number, number];
    /** min / max gap between fins */
    spacing: [number, number];
    height: number;
    z: number;
    /** global refraction multiplier (0 = clear glass) */
    refraction: number;
    /** horizontal magnification range per fin (<1 compresses, >1 stretches) */
    magnification: [number, number];
    chroma: number;
    frost: [number, number];
    opacity: [number, number];
    /** fins that react a little to the pointer: every Nth */
    reactiveEvery: number;
  };
  objects: {
    ball: { position: Vec3; radius: number };
    car: { position: Vec3; scale: number; yaw: number };
    ui: { position: Vec3; count: number };
    /** where project and journey exhibits sit, and how large */
    exhibit: { position: Vec3; scale: number };
    /** project objects, in the space right of the project wheel */
    wheelExhibit: { position: Vec3; scale: number };
    /** installation offset so text has room (desktop) */
    groupX: number;
  };
  lighting: { key: number; fill: number; env: number; rimColor: string };
  animation: { speed: number };
  camera: { from: Vec3; to: Vec3; fov: number; parallax: number };
  quality: { dpr: number; fbo: number; blurTaps: boolean; carDetail: number; ballDetail: number };
};

export const defaultConfig: InstallationConfig = {
  panels: {
    count: 11,
    width: [0.46, 0.9],
    spacing: [0.03, 0.09],
    height: 7.5,
    z: 1.6,
    refraction: 1,
    magnification: [0.62, 1.55],
    chroma: 0.75,
    frost: [0.02, 0.12],
    opacity: [0.9, 1],
    reactiveEvery: 3,
  },
  objects: {
    ball: { position: [-0.95, 0.85, -0.2], radius: 0.68 },
    car: { position: [-0.05, -0.95, 0.4], scale: 0.6, yaw: -0.6 },
    ui: { position: [0.3, 0.3, -2.6], count: 4 },
    exhibit: { position: [1.85, -0.05, 0], scale: 1 },
    wheelExhibit: { position: [2.3, -0.1, 0], scale: 0.5 },
    groupX: 1.95,
  },
  lighting: { key: 1.5, fill: 0.45, env: 0.62, rimColor: '#4C83F7' },
  animation: { speed: 1 },
  camera: { from: [0, 0.1, 10.4], to: [0.15, -0.05, 9.3], fov: 30, parallax: 0.3 },
  quality: { dpr: 1.75, fbo: 0.85, blurTaps: true, carDetail: 1, ballDetail: 1 },
};

/** Device-tier presets layered over the defaults. */
export function tierConfig(): Partial<InstallationConfig> & { tier: 'low' | 'medium' | 'high'; phone?: boolean } {
  if (typeof window === 'undefined') return { tier: 'high' };
  const w = window.innerWidth;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (w < 720) {
    // Phones: a hero-only installation. Four fins with gentle refraction, a small ball and
    // car above the headline, one interface sheet, no racing lines. The project objects
    // live inline in the phone project list (components/mobile), not in this canvas.
    return {
      tier: 'low',
      phone: true,
      panels: { ...defaultConfig.panels, count: 4, width: [0.62, 0.9], spacing: [0.05, 0.1], chroma: 0.35, refraction: 0.7, magnification: [0.82, 1.22], frost: [0.03, 0.08] },
      objects: {
        ball: { position: [-0.62, 1.95, -0.3], radius: 0.36 },
        car: { position: [0.3, 1.15, 0.3], scale: 0.31, yaw: -0.62 },
        ui: { position: [0.45, 1.85, -2.4], count: 1 },
        exhibit: { position: [0, 1.95, 0], scale: 0 },
        wheelExhibit: { position: [0, 1.95, 0], scale: 0 },
        groupX: 0,
      },
      camera: { ...defaultConfig.camera, from: [0, 0.4, 13.5], to: [0, 0.6, 12.6], parallax: 0 },
      quality: { dpr: Math.min(ratio, 1.5), fbo: 0.55, blurTaps: false, carDetail: 0.4, ballDetail: 0.4 },
    };
  }
  if (coarse && w < 1024) {
    return {
      tier: 'low',
      panels: { ...defaultConfig.panels, count: 6, width: [0.5, 0.8], chroma: 0.5 },
      objects: {
        ball: { position: [-0.6, 2.55, -0.4], radius: 0.48 },
        car: { position: [0.2, 1.75, 0.3], scale: 0.42, yaw: -0.7 },
        ui: { position: [0.3, 2.3, -2.4], count: 2 },
        exhibit: { position: [0, 1.95, 0], scale: 0.62 },
        wheelExhibit: { position: [0, 1.95, 0], scale: 0 }, // phones: list layout, no wheel
        groupX: 0,
      },
      camera: { ...defaultConfig.camera, from: [0, 0.4, 13.5], to: [0, 0.6, 12.2], parallax: 0 },
      quality: { dpr: Math.min(ratio, 1.5), fbo: 0.65, blurTaps: false, carDetail: 0.5, ballDetail: 0.5 },
    };
  }
  if (w < 1180) {
    // Portrait tablets: the copy column is wide relative to the frame, so the exhibit tucks in.
    const portrait = window.innerHeight > w;
    const exhibit = portrait ? { position: [0.95, 0.25, 0] as Vec3, scale: 0.58 } : { position: [1.45, 0, 0] as Vec3, scale: 0.8 };
    // wheel layout: landscape → right of the wheel; portrait → right of the card, beside the wheel's top half
    const wheelExhibit = portrait ? { position: [1.12, 0.95, 0] as Vec3, scale: 0.3 } : { position: [2.15, 0.35, 0] as Vec3, scale: 0.38 };
    return {
      tier: 'medium',
      panels: { ...defaultConfig.panels, count: 8 },
      objects: { ...defaultConfig.objects, groupX: 1.2, ui: { ...defaultConfig.objects.ui, count: 3 }, exhibit, wheelExhibit },
      quality: { dpr: Math.min(ratio, 1.5), fbo: 0.7, blurTaps: true, carDetail: 0.75, ballDetail: 0.75 },
    };
  }
  return { tier: 'high', quality: { ...defaultConfig.quality, dpr: Math.min(ratio, 1.75) } };
}

export function mergeConfig(...parts: Partial<InstallationConfig>[]): InstallationConfig {
  const out = structuredClone(defaultConfig);
  for (const p of parts) {
    for (const k of Object.keys(p) as (keyof InstallationConfig)[]) {
      if (p[k] && typeof p[k] === 'object') Object.assign(out[k] as object, p[k]);
    }
  }
  return out;
}

export const PALETTE = {
  bg: '#F4F5F7',
  bg2: '#ECEFF3',
  blue: '#548BFF',
  red: '#D85C5C',
  silver: '#C3CBD5',
  slate: '#697586',
  charcoal: '#1A1D23',
  ceramic: '#F3F4F6',
};
