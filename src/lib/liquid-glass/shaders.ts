/* GLSL for the liquid-glass layer (see manager.ts).

   Adapted from "Liquid Glass Shader" by shingidad, https://codepen.io/shingidad/pen/jEPxMgW
   MIT License, Copyright (c) 2025 shingidad (full text: ./LICENSE-liquid-glass-shader.txt).

   The reference draws one power-6 superellipse lens at the mouse over a background
   image: inside it the image is sampled from closer to the centre the nearer a pixel
   is to the rim (rb·5000), averaged over a 9×9 tap kernel, then lit by a vertical
   gradient (rb1), a bright ring on the rim (rb2) and a wider band along the lower rim
   (rb3). Here the same profile is driven by each element's own rounded rectangle:
   X = ρ⁶ plays the role of `roundedBox · 10000`, where ρ runs 0 → 1 from the middle of
   the element to its edge. The page is HTML, not a texture, so the lens is split in
   two: MAP_FRAG renders the reference's lens offsets as a displacement map that the
   browser applies to the real backdrop (SVG filter in backdrop-filter, Chromium), and
   SURFACE_FRAG renders its lighting over it. Both programs draw in the element's own
   CSS-pixel space, origin top-left. */

const PRECISION = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

export const VERT = /* glsl */ `
attribute vec2 aPos;
uniform vec2 uSize;
varying vec2 vPx;
void main() {
  vPx = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5) * uSize;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SHAPE = /* glsl */ `
float sdRR(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}
float band(float x, float c, float w) {
  float k = (x - c) / w;
  return exp(-k * k);
}
/* p: position from the element's centre. d: distance to the edge (negative inside).
   n: outward edge normal. X: the reference's lens profile, 0 in the middle, 1 on the rim. */
void shape(vec2 p, vec2 hs, float radius, out float d, out vec2 n, out float X) {
  float r = min(radius, min(hs.x, hs.y));
  d = sdRR(p, hs, r);
  vec2 e = vec2(0.5, 0.0);
  n = vec2(sdRR(p + e.xy, hs, r) - sdRR(p - e.xy, hs, r), sdRR(p + e.yx, hs, r) - sdRR(p - e.yx, hs, r));
  float l = length(n);
  n = l > 1e-5 ? n / l : vec2(0.0, -1.0);
  float rho = clamp(1.0 + d / min(hs.x, hs.y), 0.0, 1.0);
  float r2 = rho * rho;
  X = r2 * r2 * r2;
}
`;

/**
 * The reference's lighting, composited over the refracted backdrop (premultiplied
 * alpha; adding white reads as the reference's `colour + light`).
 *   rb1·gradient  body light, brighter toward the top, with the lower rim band (rb3)
 *                 catching light from below
 *   rb2·0.3       the bright ring just inside the edge
 * Additions for a light page and for DOM content: a light white tint (thinner over
 * the rim), a faint shade in the rim band so the
 * edge still has depth over a blank background, the pointer (the gradient's centre and
 * the ring's brightest side lean toward it), press ripples and the nav indicator.
 */
export const SURFACE_FRAG = /* glsl */ `${PRECISION}
varying vec2 vPx;
uniform vec2 uSize;
uniform float uRadius;
uniform float uPx;
uniform vec2 uLight;    // pointer direction from the centre (length 0..1), eased
uniform vec2 uPointer;  // pointer, element px
uniform float uHover;
uniform vec4 uRipple;   // centre, radius, strength
uniform vec4 uLens;     // nav indicator: centre, radii
uniform float uLensA;
uniform float uTone;    // 0 clear glass, 1 tinted (accent) glass
uniform float uTint;    // body tint, when the glass owns its fill (refraction on)
uniform float uGain;
${SHAPE}
void main() {
  vec2 hs = uSize * 0.5;
  float d; vec2 n; float X;
  shape(vPx - hs, hs, uRadius, d, n, X);
  float cover = clamp(0.5 - d / uPx, 0.0, 1.0);
  if (cover <= 0.0) { gl_FragColor = vec4(0.0); return; }

  // reference masks (rb1 body, rb2 rim ring, rb3 lower rim band)
  float rb1 = clamp((1.0 - X) * 8.0, 0.0, 1.0);
  float rb2 = clamp((0.95 - X * 0.95) * 16.0, 0.0, 1.0) - clamp((0.9 - X * 0.95) * 16.0, 0.0, 1.0);
  float rb3 = clamp((1.5 - X * 1.1) * 2.0, 0.0, 1.0) - clamp((1.0 - X * 1.1) * 2.0, 0.0, 1.0);

  // m2.y: height above the lens centre in the reference's units (its lens spans ±0.215).
  // The centre drifts a little toward the pointer, as the reference lens follows the mouse.
  vec2 centre = hs + uLight * hs * 0.12;
  float m2y = (centre.y - vPx.y) / hs.y * 0.215;
  float gradient = clamp((clamp(m2y, 0.0, 0.2) + 0.1) / 2.0, 0.0, 1.0)
                 + clamp((clamp(-m2y, -1000.0, 0.2) * rb3 + 0.1) / 2.0, 0.0, 1.0);

  float side = clamp(length(uLight), 0.0, 1.0);
  vec2 ldir = side > 1e-3 ? uLight / length(uLight) : vec2(0.0, -1.0);
  float facing = dot(n, ldir);
  float ringK = 0.3 * (0.8 + 0.55 * max(facing, 0.0) * side - 0.25 * max(-facing, 0.0) * side);

  float light = rb1 * gradient * 0.7 + rb2 * ringK;

  // tint: uTint at the top, a little less toward the bottom, thinner over the rim
  float tint = uTint * mix(1.0, 0.72, vPx.y / uSize.y) * (1.0 - 0.6 * smoothstep(0.3, 0.92, X));

  // soft reflection under the pointer
  float sig = clamp(min(uSize.x, uSize.y) * 0.55, 26.0, 280.0);
  vec2 dp = vPx - uPointer;
  float glow = exp(-dot(dp, dp) / (2.0 * sig * sig)) * uHover * 0.08 * rb1;

  // press: a ring of light runs out from the touch point, a faint shadow trailing it
  float ring = 0.0;
  float wake = 0.0;
  if (uRipple.w > 0.0) {
    float rd = length(vPx - uRipple.xy);
    float rw = 14.0 + uRipple.z * 0.08;
    ring = band(rd, uRipple.z, rw) * uRipple.w;
    wake = band(rd, uRipple.z - rw * 1.3, rw) * uRipple.w * 0.32;
  }

  // active nav indicator: light bends around the dark drop, which sits in a faint hollow
  float halo = 0.0;
  float hollow = 0.0;
  if (uLensA > 0.0 && uLens.z > 0.0) {
    float m = min(uLens.z, uLens.w);
    float ld = (length((vPx - uLens.xy) / uLens.zw) - 1.0) * m;
    float ld2 = (length((vPx - uLens.xy - vec2(0.0, 2.5)) / uLens.zw) - 1.0) * m;
    halo = (band(ld, 1.4, 1.4) * 0.38 + exp(-max(ld, 0.0) / 7.0) * 0.10) * step(0.0, ld) * uLensA;
    hollow = exp(-max(ld2, 0.0) / 4.0) * step(0.0, ld) * 0.09 * uLensA;
  }

  // depth over a blank backdrop: the rim band shades slightly, more on the side away from the pointer
  float shade = rb3 * (1.0 - smoothstep(0.93, 1.0, X)) * (0.022 + 0.03 * max(-facing, 0.0) * side) * (1.0 - 0.6 * uTone);

  float white = clamp((light + glow + ring + halo) * uGain, 0.0, 1.0);
  float a = white + tint * (1.0 - white);
  float dark = clamp(shade + hollow + wake, 0.0, 1.0);
  // white over the backdrop, a little shade under it
  gl_FragColor = vec4(vec3(a), a + dark * (1.0 - a)) * cover;
}
`;

/**
 * The reference's lens as a displacement map for the SVG filter that bends the real
 * backdrop. Its `lens = (uv - 0.5)·(1 - rb·5000) + 0.5` pulls each sample toward the
 * centre by X/2 of its distance; here the pull is toward the element's centre and eases
 * into a cap (uMax px) so a large card bends like the small reference lens instead of
 * folding half its width into the rim.
 *   R, G  x/y offset around 0.5 (feDisplacementMap scale = 2·uMax)
 *   B     frost mask: 1 where the backdrop is frosted for legibility, 0 on the clear rim
 * The map is padded by uPad on every side (neutral there) so it can slide with the pointer.
 */
export const MAP_FRAG = /* glsl */ `${PRECISION}
varying vec2 vPx;
uniform vec2 uSize;   // map size = element + 2·pad
uniform float uRadius;
uniform float uPad;
uniform float uMax;
uniform float uFrost; // where (in X) the frost starts to clear toward the rim
${SHAPE}
void main() {
  vec2 hs = uSize * 0.5 - uPad;
  vec2 p = vPx - uSize * 0.5;
  float d; vec2 n; float X;
  shape(p, hs, uRadius, d, n, X);
  vec2 v = -p * X * 0.5;
  float len = length(v);
  v *= len > 1e-4 ? (uMax * len / sqrt(len * len + uMax * uMax)) / len : 0.0;
  v *= smoothstep(0.5, -1.0, d);
  float frost = (1.0 - smoothstep(uFrost, uFrost + 0.5, X)) * step(d, 0.0);
  gl_FragColor = vec4(0.5 + 0.5 * v / uMax, frost, 1.0);
}
`;
