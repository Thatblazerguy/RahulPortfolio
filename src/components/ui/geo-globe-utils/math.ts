/** Small numeric helpers shared by the globe. */

export type RGB = [number, number, number];

export const TAU = Math.PI * 2;

export function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value;
}

/** Hermite step from 0 at `edge0` to 1 at `edge1`. */
export function smoothstep(edge0: number, edge1: number, x: number) {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function rgba(color: RGB, alpha = 1) {
  return `rgba(${Math.round(color[0])},${Math.round(color[1])},${Math.round(color[2])},${+clamp(alpha, 0, 1).toFixed(3)})`;
}
