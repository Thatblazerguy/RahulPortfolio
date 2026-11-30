/* ─────────────────────────────────────────────────────────────
   Light architectural glass.
   Each fin samples a capture of the installation (rendered without
   the fins) and remaps it: horizontal magnification about the fin's own
   screen-space centre (the reference's sliced/stretched look), a fluted
   ridge lens, normal-based refraction when the fin rotates, chromatic
   fringing, optional horizontal blur, frost toward white, crisp edges.
   ───────────────────────────────────────────────────────────── */

export const lightGlassVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying vec2 vCenter;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewW = normalize(cameraPosition - wp.xyz);
    vec4 c = projectionMatrix * viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vCenter = c.xy / c.w * 0.5 + 0.5;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const lightGlassFragment = /* glsl */ `
  uniform sampler2D uScene;
  uniform vec2  uRes;
  uniform float uTime;
  uniform float uRefraction;  // global
  uniform float uStrength;    // per fin
  uniform float uMag;         // per fin horizontal magnification
  uniform float uShift;       // per fin horizontal offset
  uniform float uFlutes;
  uniform float uPhase;
  uniform float uChroma;
  uniform float uBlur;        // 0 = off
  uniform float uFrost;
  uniform float uOpacity;
  uniform vec3  uTint;
  uniform vec2  uLight;
  uniform float uEdge;        // edge highlight strength

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying vec2 vCenter;

  vec3 tap(vec2 uv, float ca) {
    return vec3(
      texture2D(uScene, uv + vec2(ca, 0.0)).r,
      texture2D(uScene, uv).g,
      texture2D(uScene, uv - vec2(ca, 0.0)).b
    );
  }

  void main() {
    vec2 suv = gl_FragCoord.xy / uRes;
    float k = uRefraction * uStrength;

    // 1. Horizontal magnification about this fin's centre.
    float mag = mix(1.0, uMag, clamp(k, 0.0, 1.5));
    float x = vCenter.x + (suv.x - vCenter.x) / mag;

    // 2. Fluted ridges — a fine cylindrical lens pattern.
    float f = fract(vUv.x * uFlutes + uPhase);
    float r = (f - 0.5) * 2.0;
    x += r * sqrt(max(1.0 - r * r, 0.0)) * 0.006 * k;

    // 3. Fixed lateral displacement + gentle living warp.
    x += uShift * k;
    float y = suv.y + sin(vUv.y * 6.0 + uTime * 0.25 + uPhase * 2.0) * 0.0025 * k;
    x += sin(vUv.y * 2.4 - uTime * 0.18 + uPhase) * 0.0025 * k;

    // 4. Refraction through the actual surface when the fin turns.
    vec3 I = -vViewW;
    vec3 R = refract(I, normalize(vNormalW), 0.67);
    vec2 uv = vec2(x, y) + (R.xy - I.xy) * 0.06 * k;

    float ca = uChroma * k * 0.0035;
    vec3 col = tap(uv, ca);
    if (uBlur > 0.0) {
      vec2 b = vec2(uBlur * 0.0035, 0.0);
      col = col * 0.4 + tap(uv + b, ca) * 0.3 + tap(uv - b, ca) * 0.3;
    }

    // Glass body: frost toward cool white, faint tint.
    col = mix(col, uTint, uFrost);
    // Shading across the fin, like light falling through a thick sheet.
    col *= mix(0.9, 1.03, smoothstep(0.0, 1.0, vUv.x));

    // Edges: polished bright bevel + a hairline just inside it.
    float ex = min(vUv.x, 1.0 - vUv.x);
    float bevel = 1.0 - smoothstep(0.0, 0.01, ex);
    float hair = smoothstep(0.008, 0.012, ex) * (1.0 - smoothstep(0.012, 0.02, ex));
    col = mix(col, vec3(1.0), bevel * 0.85 * uEdge);
    col *= 1.0 - hair * 0.22 * uEdge;

    // Fresnel + soft specular band following the light.
    float fres = pow(1.0 - abs(dot(normalize(vNormalW), vViewW)), 3.0);
    col += fres * 0.18;
    float band = exp(-pow((suv.x - uLight.x) * 5.0, 2.0)) * (0.6 + 0.4 * vUv.y);
    col += band * 0.045;

    gl_FragColor = vec4(min(col, vec3(1.0)), uOpacity);
    #include <colorspace_fragment>
  }
`;

/* Studio backdrop: cool off-white sweep with a soft light pool and
   faint drafting lines for the fins to bend. */
export const studioBackdropFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  uniform vec3 uLine;
  uniform vec2 uLight;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    vec3 col = mix(uBottom, uTop, smoothstep(0.05, 0.85, uv.y));
    vec2 g = (uv - vec2(0.42 + uLight.x * 0.08, 0.6)) * vec2(1.5, 1.0);
    col += exp(-dot(g, g) * 5.0) * 0.035;
    float lx = abs(fract(uv.x * 28.0) - 0.5);
    float ly = abs(fract(uv.y * 16.0) - 0.5);
    float grid = (1.0 - smoothstep(0.0, 0.01, lx)) * 0.5 + (1.0 - smoothstep(0.0, 0.012, ly)) * 0.25;
    col = mix(col, uLine, grid * 0.14 * smoothstep(0.0, 0.5, uv.y));
    col = mix(col, uLine, exp(-pow((uv.y - 0.3) * 220.0, 2.0)) * 0.35);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export const passVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
