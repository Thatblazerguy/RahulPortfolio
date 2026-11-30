/**
 * Geometry, motion and drawing helpers for GeoGlobe.
 *
 * World space: unit vectors with x = cos(lat)·cos(lon), y = cos(lat)·sin(lon), z = sin(lat).
 * View space: x right, y up, z toward the viewer. A view's `rotation` is a row-major 3×3 whose rows are the
 * east, north and outward vectors at the point facing the viewer, so `rotation · world` gives view coordinates.
 *
 * Land comes from Natural Earth (1:110m) via the `world-atlas` package: rasterised once into an equirectangular
 * mask for the land dots, and kept as rings of unit vectors for the coastline.
 */
import * as React from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110 from "world-atlas/land-110m.json";

import { clamp, mixRgb, rgba, type RGB } from "./math";
import { springStep, type Spring } from "./motion";

/* Types ------------------------------------------------------------------------------------------------- */

export interface LatLon {
  readonly lat: number;
  readonly lon: number;
}

export type Vec3 = [number, number, number];

export interface GlobeView {
  cx: number;
  cy: number;
  radius: number;
  rotation: Float64Array;
}

export interface ScreenPoint {
  x: number;
  y: number;
  /** View depth: 1 at the centre of the disc, 0 at the limb, negative behind. */
  z: number;
}

export const DEG = Math.PI / 180;

/* Coordinates --------------------------------------------------------------------------------------------- */

export function createScreenPoint(): ScreenPoint {
  return { x: 0, y: 0, z: 0 };
}

/** Longitude wrapped into (-180, 180]. */
export function wrapLongitude(lon: number) {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
}

/** Signed shortest turn from longitude `from` to `to`, in degrees. */
export function angleDelta(from: number, to: number) {
  return wrapLongitude(to - from);
}

export function isValidLatLon(point: Partial<LatLon> | null | undefined): point is LatLon {
  return (
    !!point &&
    typeof point.lat === "number" &&
    typeof point.lon === "number" &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lon) &&
    point.lat >= -90 &&
    point.lat <= 90
  );
}

export function latLonToVector(lat: number, lon: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const phi = lat * DEG;
  const lambda = lon * DEG;
  const c = Math.cos(phi);
  out[0] = c * Math.cos(lambda);
  out[1] = c * Math.sin(lambda);
  out[2] = Math.sin(phi);
  return out;
}

/** Rotation that puts (lon, lat) at the centre of the disc with north up. */
export function rotationFromView(lon: number, lat: number, out = new Float64Array(9)) {
  const phi = lat * DEG;
  const lambda = lon * DEG;
  const sp = Math.sin(phi);
  const cp = Math.cos(phi);
  const sl = Math.sin(lambda);
  const cl = Math.cos(lambda);
  // east
  out[0] = -sl;
  out[1] = cl;
  out[2] = 0;
  // north
  out[3] = -sp * cl;
  out[4] = -sp * sl;
  out[5] = cp;
  // outward, toward the viewer
  out[6] = cp * cl;
  out[7] = cp * sl;
  out[8] = sp;
  return out;
}

/** Projects a point onto the screen. Returns whether it is on the near side. */
export function projectLatLonGlobe(view: GlobeView, lat: number, lon: number, out: ScreenPoint) {
  const phi = lat * DEG;
  const lambda = lon * DEG;
  const c = Math.cos(phi);
  const x = c * Math.cos(lambda);
  const y = c * Math.sin(lambda);
  const z = Math.sin(phi);
  const m = view.rotation;
  out.x = view.cx + (m[0] * x + m[1] * y + m[2] * z) * view.radius;
  out.y = view.cy - (m[3] * x + m[4] * y + m[5] * z) * view.radius;
  out.z = m[6] * x + m[7] * y + m[8] * z;
  return out.z > 0;
}

/** Great-circle angle between two points, radians. */
export function centralAngle(a: LatLon, b: LatLon) {
  const dLat = (b.lat - a.lat) * DEG;
  const dLon = (b.lon - a.lon) * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** A view-space point above the surface is hidden when it is behind the globe's disc. */
export function isOccluded(vx: number, vy: number, vz: number) {
  return vz < 0 && vx * vx + vy * vy < 1;
}

/* Arcs ---------------------------------------------------------------------------------------------------- */

/** Peak altitude of an arc (share of the radius): higher the farther it travels. */
export function arcLift(angle: number, lift: number) {
  // square root: short hops still read as a lift, long hauls top out at `lift`
  return lift * Math.sqrt(clamp(angle / Math.PI, 0, 1));
}

/** World xyz samples along the great circle from `a` to `b`, lifted by `lift`·sin(πt). */
export function globeArc(a: LatLon, b: LatLon, options: { segments: number; lift: number }) {
  const { segments, lift } = options;
  const p = latLonToVector(a.lat, a.lon);
  const q = latLonToVector(b.lat, b.lon);
  const omega = Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1));
  const sin = Math.sin(omega);
  const out = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let wa = 1 - t;
    let wb = t;
    if (sin > 1e-6) {
      wa = Math.sin((1 - t) * omega) / sin;
      wb = Math.sin(t * omega) / sin;
    }
    let x = p[0] * wa + q[0] * wb;
    let y = p[1] * wa + q[1] * wb;
    let z = p[2] * wa + q[2] * wb;
    const scale = (1 + lift * Math.sin(Math.PI * t)) / (Math.hypot(x, y, z) || 1);
    x *= scale;
    y *= scale;
    z *= scale;
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

export interface ArcLengthTable {
  readonly xs: Float32Array;
  readonly ys: Float32Array;
  readonly count: number;
  /** Cumulative screen length at each sample. */
  readonly distances: Float32Array;
  length: number;
}

/** Cumulative lengths of a screen polyline; reuses `out` when given. */
export function buildArcLength(xs: Float32Array, ys: Float32Array, count: number, out?: ArcLengthTable): ArcLengthTable {
  const table = out ?? { xs, ys, count, distances: new Float32Array(count), length: 0 };
  const d = table.distances;
  let total = 0;
  d[0] = 0;
  for (let i = 1; i < count; i++) {
    total += Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
    d[i] = total;
  }
  table.length = total;
  return table;
}

function segmentIndex(table: ArcLengthTable, s: number) {
  let low = 0;
  let high = Math.max(0, table.count - 2);
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (table.distances[middle] <= s) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Point (and direction) at screen distance `s` along the table. */
export function pointAtDistance(table: ArcLengthTable, s: number, out: { x: number; y: number; angle: number }) {
  const i = segmentIndex(table, s);
  const j = Math.min(table.count - 1, i + 1);
  const d0 = table.distances[i];
  const span = table.distances[j] - d0;
  const t = span > 0 ? clamp((s - d0) / span, 0, 1) : 0;
  const dx = table.xs[j] - table.xs[i];
  const dy = table.ys[j] - table.ys[i];
  out.x = table.xs[i] + dx * t;
  out.y = table.ys[i] + dy * t;
  out.angle = Math.atan2(dy, dx);
  return out;
}

/** Calls `visit` at every multiple of `spacing` between `from` and `to` (so dots stay put as the ends move). */
export function forEachDot(
  table: ArcLengthTable,
  spacing: number,
  from: number,
  to: number,
  visit: (x: number, y: number, s: number) => void,
) {
  if (spacing <= 0 || to <= from || table.count < 2) return;
  const { xs, ys, distances } = table;
  const last = table.count - 2;
  let segment = 0;
  for (let s = Math.ceil(from / spacing) * spacing; s <= to; s += spacing) {
    while (segment < last && distances[segment + 1] < s) segment++;
    const d0 = distances[segment];
    const span = distances[segment + 1] - d0;
    const t = span > 0 ? clamp((s - d0) / span, 0, 1) : 0;
    visit(xs[segment] + (xs[segment + 1] - xs[segment]) * t, ys[segment] + (ys[segment + 1] - ys[segment]) * t, s);
  }
}

/** CSS-style cubic-bezier easing. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const error = sampleX(t) - x;
      const slope = slopeX(t);
      if (Math.abs(error) < 1e-5 || Math.abs(slope) < 1e-6) break;
      t -= error / slope;
    }
    t = clamp(t, 0, 1);
    return sampleY(t);
  };
}

/** Brightness of a dot `distance` px from an expanding ring front; `jitter` (0–1) makes the ring uneven. */
export function ringFront(distance: number, radius: number, width: number, jitter: number, amplitude: number) {
  if (radius <= 0) return 0;
  const front = radius + (jitter - 0.5) * 2 * amplitude;
  const d = Math.abs(distance - front);
  if (d >= width) return 0;
  const k = 1 - d / width;
  return k * k * (3 - 2 * k);
}

/* Land ---------------------------------------------------------------------------------------------------- */

type Ring = readonly (readonly [number, number])[];

let landRings: Ring[] | null = null;

function rings(): Ring[] {
  if (landRings) return landRings;
  const topology = land110 as unknown as Topology<{ land: GeometryCollection }>;
  const geo = feature(topology, topology.objects.land) as unknown as {
    features?: { geometry: { type: string; coordinates: unknown } }[];
    geometry?: { type: string; coordinates: unknown };
  };
  const geometries = geo.features ? geo.features.map((f) => f.geometry) : geo.geometry ? [geo.geometry] : [];
  const out: Ring[] = [];
  for (const geometry of geometries) {
    if (geometry.type === "Polygon") out.push(...(geometry.coordinates as Ring[]));
    else if (geometry.type === "MultiPolygon") for (const polygon of geometry.coordinates as Ring[][]) out.push(...polygon);
  }
  landRings = out;
  return out;
}

const MASK_W = 2048;
const MASK_H = 1024;
let landMask: Uint8Array | null = null;

/** Land as an equirectangular bitmap, drawn once on a canvas. */
function mask(): Uint8Array {
  if (landMask) return landMask;
  const canvas = document.createElement("canvas");
  canvas.width = MASK_W;
  canvas.height = MASK_H;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const bits = new Uint8Array(MASK_W * MASK_H);
  if (!context) return (landMask = bits);
  context.fillStyle = "#fff";
  context.beginPath();
  for (const ring of rings()) {
    // Unwrap rings that cross ±180° (Fiji, Chukotka) so their fill does not span the whole map, and draw each
    // ring one map-width either side too so the part that runs off one edge comes in at the other.
    const points: [number, number][] = [];
    let shift = 0;
    let previous = ring[0]?.[0] ?? 0;
    let minLon = Infinity;
    let maxLon = -Infinity;
    let latSum = 0;
    for (const [lon, lat] of ring) {
      if (lon - previous > 180) shift -= 360;
      else if (previous - lon > 180) shift += 360;
      previous = lon;
      const unwrapped = lon + shift;
      minLon = Math.min(minLon, unwrapped);
      maxLon = Math.max(maxLon, unwrapped);
      latSum += lat;
      points.push([unwrapped, lat]);
    }
    if (!points.length) continue;
    // a ring that goes all the way round (Antarctica) closes through its pole
    if (maxLon - minLon >= 359) {
      const pole = latSum < 0 ? -90 : 90;
      points.push([points[points.length - 1][0], pole], [points[0][0], pole]);
    }
    for (const offset of [-360, 0, 360]) {
      points.forEach(([lon, lat], i) => {
        const x = ((lon + offset + 180) / 360) * MASK_W;
        const y = ((90 - lat) / 180) * MASK_H;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
    }
  }
  context.fill("evenodd");
  const data = context.getImageData(0, 0, MASK_W, MASK_H).data;
  for (let i = 0; i < bits.length; i++) bits[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  landMask = bits;
  return bits;
}

export function isLand(lat: number, lon: number) {
  const bits = mask();
  const x = Math.min(MASK_W - 1, Math.max(0, Math.floor(((wrapLongitude(lon) + 180) / 360) * MASK_W)));
  const y = Math.min(MASK_H - 1, Math.max(0, Math.floor(((90 - lat) / 180) * MASK_H)));
  return bits[y * MASK_W + x] === 1;
}

export interface SphereLattice {
  readonly count: number;
  /** World xyz per dot. */
  readonly xyz: Float32Array;
  /** A stable 0–1 value per dot, for uneven effects. */
  readonly jitter: Float32Array;
}

/** Dot spacing in degrees that gives `pitch` px between dots at the centre of a globe of `radius` px. */
export function spacingForRadius(radius: number, pitch: number) {
  return radius > 0 ? pitch / radius / DEG : 10;
}

const latticeCache = new Map<string, SphereLattice>();

/** Dots in latitude rows, each row evenly spaced around its circle; optionally land only. */
export function sphereLattice(options: { spacingDeg: number; method?: "rows"; landOnly?: boolean }): SphereLattice {
  const spacing = Math.max(0.2, options.spacingDeg);
  const key = `${spacing.toFixed(4)}:${options.landOnly ? 1 : 0}`;
  const cached = latticeCache.get(key);
  if (cached) return cached;
  const xyz: number[] = [];
  const jitter: number[] = [];
  let row = 0;
  for (let lat = -90 + spacing / 2; lat < 90; lat += spacing, row++) {
    const n = Math.max(1, Math.round((360 * Math.cos(lat * DEG)) / spacing));
    const step = 360 / n;
    const offset = (row % 2) * step * 0.5;
    for (let k = 0; k < n; k++) {
      const lon = -180 + offset + k * step;
      if (options.landOnly && !isLand(lat, lon)) continue;
      const v = latLonToVector(lat, lon);
      xyz.push(v[0], v[1], v[2]);
      // hash of the dot's grid cell, so the same dot always gets the same jitter
      let h = Math.imul(row * 7919 + k, 2654435761) >>> 0;
      h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
      jitter.push((h & 0xffff) / 0xffff);
    }
  }
  const lattice = { count: jitter.length, xyz: new Float32Array(xyz), jitter: new Float32Array(jitter) };
  if (latticeCache.size > 12) latticeCache.clear();
  latticeCache.set(key, lattice);
  return lattice;
}

let coastVectors: Float32Array[] | null = null;

/** Adds the visible coastline segments to the current path (caller strokes). */
export function traceGlobeCoastlines(context: CanvasRenderingContext2D, view: GlobeView) {
  if (!coastVectors) {
    // Cut edges are not coast: a vertex at a pole, or an edge running along ±180°, becomes a break (NaN).
    coastVectors = rings().map((ring) => {
      const out = new Float32Array(ring.length * 3);
      ring.forEach(([lon, lat], i) => {
        const next = ring[i + 1];
        const onCut = Math.abs(lat) >= 89.9 || (next && Math.abs(lon) >= 179.99 && Math.abs(next[0]) >= 179.99);
        if (onCut) {
          out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = Number.NaN;
          return;
        }
        const v = latLonToVector(lat, lon);
        out[i * 3] = v[0];
        out[i * 3 + 1] = v[1];
        out[i * 3 + 2] = v[2];
      });
      return out;
    });
  }
  const m = view.rotation;
  const { cx, cy, radius } = view;
  for (const ring of coastVectors) {
    let drawing = false;
    for (let i = 0; i < ring.length; i += 3) {
      const x = ring[i];
      const y = ring[i + 1];
      const z = ring[i + 2];
      const vz = m[6] * x + m[7] * y + m[8] * z;
      // NaN (a cut) fails this too; the cutoff matches the land dots, so no coast without land at the limb
      if (!(vz > 0.05)) {
        drawing = false;
        continue;
      }
      const sx = cx + (m[0] * x + m[1] * y + m[2] * z) * radius;
      const sy = cy - (m[3] * x + m[4] * y + m[5] * z) * radius;
      if (drawing) context.lineTo(sx, sy);
      else context.moveTo(sx, sy);
      drawing = true;
    }
  }
}

/** The near-side graticule of a globe drawn in a `size`×`size` box, as an SVG path (for the server placeholder). */
export function graticuleSvgPath(options: { size: number; centerLon: number; centerLat: number; step: number }) {
  const { size, centerLon, centerLat, step } = options;
  const r = size / 2;
  const m = rotationFromView(centerLon, centerLat);
  const parts: string[] = [];
  const v: Vec3 = [0, 0, 0];
  const line = (points: [number, number][]) => {
    let drawing = false;
    for (const [lat, lon] of points) {
      latLonToVector(lat, lon, v);
      const z = m[6] * v[0] + m[7] * v[1] + m[8] * v[2];
      if (z <= 0) {
        drawing = false;
        continue;
      }
      const x = r + (m[0] * v[0] + m[1] * v[1] + m[2] * v[2]) * r;
      const y = r - (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]) * r;
      parts.push(`${drawing ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
      drawing = true;
    }
  };
  for (let lat = -90 + step; lat < 90; lat += step) {
    const points: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 3) points.push([lat, lon]);
    line(points);
  }
  for (let lon = -180; lon < 180; lon += step) {
    const points: [number, number][] = [];
    for (let lat = -90; lat <= 90; lat += 3) points.push([lat, lon]);
    line(points);
  }
  return parts.join("");
}

/* Ink ----------------------------------------------------------------------------------------------------- */

/** CSS custom properties (without `--`) the globe reads its colours from. */
export const GEO_TOKENS = [
  "card",
  "foreground",
  "border",
  "lumesec",
  "lumesec-info",
  "lumesec-success",
  "lumesec-warning",
  "destructive",
  "lumesec-shine",
  "lumesec-glint",
] as const;

export interface GeoInk {
  readonly dark: boolean;
  readonly card: RGB;
  readonly foreground: RGB;
  readonly border: RGB;
  readonly accent: RGB;
  readonly info: RGB;
  readonly success: RGB;
  readonly warning: RGB;
  readonly destructive: RGB;
  /** Land dots: the foreground 55 % over the card. */
  readonly landStrong: RGB;
  readonly coast: RGB;
  /** The hottest shade: the glint in dark themes, the deep shine in light ones. */
  readonly hot: RGB;
}

const luminance = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

export function geoInk(colors: Record<string, RGB>): GeoInk {
  const get = (name: string): RGB => colors[name] ?? [128, 128, 128];
  const card = get("card");
  const foreground = get("foreground");
  const dark = luminance(card) < 0.5;
  return {
    dark,
    card,
    foreground,
    border: get("border"),
    accent: get("lumesec"),
    info: get("lumesec-info"),
    success: get("lumesec-success"),
    warning: get("lumesec-warning"),
    destructive: get("destructive"),
    landStrong: mixRgb(card, foreground, 0.55),
    coast: foreground,
    hot: dark ? get("lumesec-glint") : get("lumesec-shine"),
  };
}

export function toneColor(ink: GeoInk, tone: "accent" | "info" | "success" | "warning" | "destructive"): RGB {
  switch (tone) {
    case "info":
      return ink.info;
    case "success":
      return ink.success;
    case "warning":
      return ink.warning;
    case "destructive":
      return ink.destructive;
    default:
      return ink.accent;
  }
}

/* Dot batches ---------------------------------------------------------------------------------------------- */

export interface DotBatch {
  /** Queues a round dot. `tone` 0–1 runs along the batch's colours; `alpha` 0–1. */
  add(x: number, y: number, size: number, tone: number, alpha: number): void;
  /** Draws the queued dots, grouped by colour, and empties the batch. */
  flush(context: CanvasRenderingContext2D): void;
}

/** Dots grouped into a fixed set of colours (tone steps × alpha levels), so a frame sets few fill styles. */
export function createDotBatch(
  capacity: number,
  colors: readonly RGB[],
  options: { tones?: number; levels?: number } = {},
): DotBatch {
  const tones = Math.max(1, options.tones ?? 16);
  const levels = Math.max(2, options.levels ?? 16);
  const styles: (string | undefined)[] = new Array(tones * levels);
  let size = Math.max(16, capacity);
  let xs = new Float32Array(size);
  let ys = new Float32Array(size);
  let ss = new Float32Array(size);
  let keys = new Uint16Array(size);
  let count = 0;
  const counts = new Uint32Array(tones * levels);
  let order = new Uint32Array(size);

  const colorAt = (t: number): RGB => {
    if (colors.length === 1) return colors[0];
    const scaled = clamp(t, 0, 1) * (colors.length - 1);
    const i = Math.min(colors.length - 2, Math.floor(scaled));
    return mixRgb(colors[i], colors[i + 1], scaled - i);
  };
  const style = (key: number) => {
    let s = styles[key];
    if (!s) {
      const tone = Math.floor(key / levels);
      const level = key % levels;
      s = rgba(colorAt(tones === 1 ? 0 : tone / (tones - 1)), level / (levels - 1));
      styles[key] = s;
    }
    return s;
  };
  const grow = () => {
    size *= 2;
    const grown = (a: Float32Array) => {
      const b = new Float32Array(size);
      b.set(a);
      return b;
    };
    xs = grown(xs);
    ys = grown(ys);
    ss = grown(ss);
    const k = new Uint16Array(size);
    k.set(keys);
    keys = k;
    order = new Uint32Array(size);
  };

  return {
    add(x, y, s, tone, alpha) {
      const level = Math.round(clamp(alpha, 0, 1) * (levels - 1));
      if (level <= 0) return;
      if (count >= size) grow();
      const toneIndex = tones === 1 ? 0 : Math.round(clamp(tone, 0, 1) * (tones - 1));
      xs[count] = x;
      ys[count] = y;
      ss[count] = s;
      keys[count] = toneIndex * levels + level;
      count++;
    },
    flush(context) {
      if (!count) return;
      counts.fill(0);
      for (let i = 0; i < count; i++) counts[keys[i]]++;
      // counting sort into `order`, by colour
      let offset = 0;
      const starts = new Uint32Array(counts.length);
      for (let k = 0; k < counts.length; k++) {
        starts[k] = offset;
        offset += counts[k];
      }
      const cursor = starts.slice();
      for (let i = 0; i < count; i++) order[cursor[keys[i]]++] = i;
      for (let k = 0; k < counts.length; k++) {
        const n = counts[k];
        if (!n) continue;
        context.fillStyle = style(k);
        context.beginPath();
        for (let j = starts[k]; j < starts[k] + n; j++) {
          const i = order[j];
          const r = ss[i] / 2;
          context.moveTo(xs[i] + r, ys[i]);
          context.arc(xs[i], ys[i], r, 0, Math.PI * 2);
        }
        context.fill();
      }
      count = 0;
    },
  };
}

/* Motion -------------------------------------------------------------------------------------------------- */

export interface GlobeMotion {
  /** Unwrapped while moving; wrapped once at rest. */
  lon: number;
  lat: number;
  zoom: number;
  /** Where a fly-to is heading, or null. */
  target: { lon: number; lat: number; zoom: number } | null;
  /** Coasting speed after a drag, degrees per second. */
  velocityLon: number;
  velocityLat: number;
  dragging: boolean;
  /** Degrees per second while idle; 0 is off. */
  autoRotate: number;
  /** performance.now() of the last interaction. */
  lastInteraction: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly latLimit: number;
  readonly springs: { lon: Spring; lat: Spring; zoom: Spring };
}

const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.6;
const IDLE_MS = 2500;

export function createGlobeMotion(options: {
  lon: number;
  lat: number;
  zoom?: number;
  stiffness?: number;
  damping?: number;
  latLimit?: number;
}): GlobeMotion {
  const latLimit = options.latLimit ?? 60;
  return {
    lon: options.lon,
    lat: clamp(options.lat, -latLimit, latLimit),
    zoom: clamp(options.zoom ?? 1, MIN_ZOOM, MAX_ZOOM),
    target: null,
    velocityLon: 0,
    velocityLat: 0,
    dragging: false,
    autoRotate: 0,
    lastInteraction: 0,
    stiffness: options.stiffness ?? 120,
    damping: options.damping ?? 0.85,
    latLimit,
    springs: { lon: { position: 0, velocity: 0 }, lat: { position: 0, velocity: 0 }, zoom: { position: 0, velocity: 0 } },
  };
}

/** Turns the globe toward a point (and optionally to a zoom), on a spring. */
export function flyTo(state: GlobeMotion, point: LatLon, zoom?: number) {
  const from = state.target ?? state;
  const flying = state.target !== null;
  state.target = {
    lon: state.lon + angleDelta(state.lon, point.lon),
    lat: clamp(point.lat, -state.latLimit, state.latLimit),
    zoom: clamp(zoom ?? from.zoom, MIN_ZOOM, MAX_ZOOM),
  };
  // a retarget keeps the flight's momentum; a fresh flight starts from any coasting speed
  if (!flying && !state.dragging) {
    state.springs.lon.velocity = state.velocityLon;
    state.springs.lat.velocity = state.velocityLat;
    state.springs.zoom.velocity = 0;
  }
  state.velocityLon = state.velocityLat = 0;
  state.lastInteraction = performance.now();
}

/** Moves the target by degrees (and zoom by a factor of e^dZoom). */
export function nudgeGlobe(state: GlobeMotion, dLon: number, dLat: number, dZoom = 0) {
  const base = state.target ?? state;
  state.target = {
    lon: base.lon + dLon,
    lat: clamp(base.lat + dLat, -state.latLimit, state.latLimit),
    zoom: clamp(base.zoom * Math.exp(dZoom), MIN_ZOOM, MAX_ZOOM),
  };
  state.lastInteraction = performance.now();
}

/** Advances fly-tos, coasting and auto-rotation. Returns whether the globe is still moving. */
export function stepGlobeMotion(state: GlobeMotion, delta: number, reduced: boolean) {
  if (state.dragging) return true;
  let moving = false;
  const target = state.target;
  if (target) {
    if (reduced) {
      state.lon = target.lon;
      state.lat = target.lat;
      state.zoom = target.zoom;
      state.target = null;
    } else {
      const { lon, lat, zoom } = state.springs;
      lon.position = state.lon;
      lat.position = state.lat;
      zoom.position = state.zoom;
      springStep(lon, target.lon, delta, state.stiffness, state.damping);
      springStep(lat, target.lat, delta, state.stiffness, state.damping);
      springStep(zoom, target.zoom, delta, state.stiffness, state.damping);
      state.lon = lon.position;
      state.lat = clamp(lat.position, -state.latLimit, state.latLimit);
      state.zoom = clamp(zoom.position, MIN_ZOOM, MAX_ZOOM);
      const settled =
        Math.abs(state.lon - target.lon) < 0.01 &&
        Math.abs(state.lat - target.lat) < 0.01 &&
        Math.abs(state.zoom - target.zoom) < 0.0005 &&
        Math.abs(lon.velocity) < 0.05 &&
        Math.abs(lat.velocity) < 0.05 &&
        Math.abs(zoom.velocity) < 0.005;
      if (settled) {
        state.lon = target.lon;
        state.lat = target.lat;
        state.zoom = target.zoom;
        state.target = null;
        lon.velocity = lat.velocity = zoom.velocity = 0;
      } else moving = true;
    }
  } else if (!reduced && (Math.abs(state.velocityLon) > 0.5 || Math.abs(state.velocityLat) > 0.5)) {
    state.lon += state.velocityLon * delta;
    state.lat = clamp(state.lat + state.velocityLat * delta, -state.latLimit, state.latLimit);
    const friction = Math.exp(-3 * delta);
    state.velocityLon *= friction;
    state.velocityLat *= friction;
    moving = true;
  } else {
    state.velocityLon = state.velocityLat = 0;
  }
  if (state.autoRotate > 0 && !reduced && !state.target) {
    if (performance.now() - state.lastInteraction > IDLE_MS) state.lon += state.autoRotate * delta;
    moving = true;
  }
  if (!moving && !state.target) state.lon = wrapLongitude(state.lon);
  return moving;
}

/**
 * Pointer drag on `surface` turns the globe so the point under the finger follows it, then coasts. With
 * `axis: "x"` only longitude turns, so vertical touch drags still scroll the page. A short press is a tap.
 */
export function useGlobeDrag(
  surfaceRef: React.RefObject<HTMLElement | null>,
  motion: { readonly current: GlobeMotion },
  options: { radius: () => number; axis?: "x" | "both"; onChange?: () => void; onTap?: () => void },
) {
  const optionsRef = React.useRef(options);
  React.useEffect(() => {
    optionsRef.current = options;
  });
  React.useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    let pointer: number | null = null;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let startLon = 0;
    let startLat = 0;
    let lastTime = 0;
    let lastLon = 0;
    let lastLat = 0;
    let speedLon = 0;
    let speedLat = 0;
    let moved = false;

    const down = (event: PointerEvent) => {
      if (pointer !== null || (event.pointerType === "mouse" && event.button !== 0)) return;
      const state = motion.current;
      pointer = event.pointerId;
      surface.setPointerCapture?.(event.pointerId);
      startX = event.clientX;
      startY = event.clientY;
      startTime = lastTime = performance.now();
      if (state.target) {
        // grabbing mid-flight holds the globe where it is
        state.target = null;
      }
      startLon = lastLon = state.lon;
      startLat = lastLat = state.lat;
      speedLon = speedLat = 0;
      moved = false;
      state.dragging = true;
      state.velocityLon = state.velocityLat = 0;
      state.lastInteraction = startTime;
      optionsRef.current.onChange?.();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      const state = motion.current;
      const radius = optionsRef.current.radius();
      if (radius <= 0) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.hypot(dx, dy) > 4) moved = true;
      state.lon = startLon - dx / radius / DEG;
      if (optionsRef.current.axis === "both")
        state.lat = clamp(startLat + dy / radius / DEG, -state.latLimit, state.latLimit);
      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      if (dt > 0) {
        speedLon = speedLon * 0.6 + ((state.lon - lastLon) / dt) * 0.4;
        speedLat = speedLat * 0.6 + ((state.lat - lastLat) / dt) * 0.4;
      }
      lastTime = now;
      lastLon = state.lon;
      lastLat = state.lat;
      state.lastInteraction = now;
      optionsRef.current.onChange?.();
    };
    const end = (event: PointerEvent, cancelled: boolean) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      const state = motion.current;
      state.dragging = false;
      const now = performance.now();
      const stale = now - lastTime > 80;
      state.velocityLon = stale ? 0 : clamp(speedLon, -400, 400);
      state.velocityLat = stale ? 0 : clamp(speedLat, -200, 200);
      state.lastInteraction = now;
      if (!cancelled && !moved && now - startTime < 400) optionsRef.current.onTap?.();
      optionsRef.current.onChange?.();
    };
    const up = (event: PointerEvent) => end(event, false);
    const cancel = (event: PointerEvent) => end(event, true);
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerup", up);
    surface.addEventListener("pointercancel", cancel);
    return () => {
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerup", up);
      surface.removeEventListener("pointercancel", cancel);
    };
  }, [surfaceRef, motion]);
}

/* Keyboard and labels ------------------------------------------------------------------------------------- */

export type Direction = "left" | "right" | "up" | "down";

export const ARROW_DIRECTIONS: Readonly<Record<string, Direction | undefined>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

/** Index of the nearest point in `direction` from `points[index]` (screen-like: y grows down), or `index`. */
export function spatialNavigate(points: readonly { x: number; y: number }[], index: number, direction: Direction) {
  const origin = points[index];
  if (!origin) return index;
  let best = index;
  let bestScore = Infinity;
  points.forEach((point, i) => {
    if (i === index) return;
    const dx = point.x - origin.x;
    const dy = point.y - origin.y;
    const along = direction === "right" ? dx : direction === "left" ? -dx : direction === "down" ? dy : -dy;
    const across = direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
    if (along <= 0) return;
    const score = along + across * 2;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

export interface LabelAnchor {
  x: number;
  y: number;
  /** Size of the label; zero for an obstacle point that has no label. */
  width: number;
  height: number;
  priority: number;
  gap?: number;
}

export interface LabelPlacement {
  side: "top" | "right" | "bottom" | "left";
  visible: boolean;
}

const SIDES: LabelPlacement["side"][] = ["right", "top", "left", "bottom"];

/** Picks a side for each labelled anchor that stays in bounds and clear of the other anchors' points. */
export function placeLabels(anchors: readonly LabelAnchor[], width: number, height: number): LabelPlacement[] {
  const points = anchors.map((a) => ({ x: a.x, y: a.y }));
  return anchors.map((anchor, index) => {
    if (anchor.width <= 0 || anchor.height <= 0) return { side: "right", visible: false };
    const gap = anchor.gap ?? 8;
    for (const side of SIDES) {
      const x =
        side === "right" ? anchor.x + gap : side === "left" ? anchor.x - gap - anchor.width : anchor.x - anchor.width / 2;
      const y =
        side === "top" ? anchor.y - gap - anchor.height : side === "bottom" ? anchor.y + gap : anchor.y - anchor.height / 2;
      if (x < 0 || y < 0 || x + anchor.width > width || y + anchor.height > height) continue;
      const blocked = points.some(
        (p, i) => i !== index && p.x > x - 4 && p.x < x + anchor.width + 4 && p.y > y - 4 && p.y < y + anchor.height + 4,
      );
      if (!blocked) return { side, visible: true };
    }
    return { side: "right", visible: false };
  });
}
