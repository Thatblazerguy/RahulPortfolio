import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Rig } from '../personal/rig';

export type RigRef = React.RefObject<Rig>;

/**
 * Mounts its children only while the narrative stage is inside [min, max].
 * Keeps far-away exhibits out of memory; geometry is disposed on unmount.
 */
export function Gate({ rig, min, max, children }: { rig: RigRef; min: number; max: number; children: ReactNode }) {
  const [on, setOn] = useState(false);
  const cur = useRef(false);
  useFrame(() => {
    const s = rig.current?.stage ?? 0;
    const next = s > min && s < max;
    if (next !== cur.current) {
      cur.current = next;
      setOn(next);
    }
  });
  return on ? <>{children}</> : null;
}

/** Translucent architectural glass for panels (no transmission pass: cheap and bright). */
export function makeGlass(tint = '#FFFFFF', opacity = 0.34) {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    roughness: 0.08,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** Canvas texture helper. Drawing happens once; the texture is disposed by the caller. */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  // Canvas text doesn't wait for web fonts: repaint once the site's faces are in.
  onCanvasFontsReady(() => {
    g.clearRect(0, 0, w, h);
    draw(g);
    t.needsUpdate = true;
  });
  return t;
}

/* Canvas text uses the site's type system: DM Sans for UI, Orange Avenue for editorial. */
export const FONT = '"DM Sans Variable", "DM Sans", "Helvetica Neue", Arial, sans-serif';
/** Readouts in the scene mock-ups (formerly a mono face); DM Sans keeps the system to three families. */
export const MONO = FONT;
export const EDITORIAL = '"Orange Avenue", Georgia, serif';

let fontsReady: Promise<unknown> | null = null;
/** Runs `paint` after DM Sans and Orange Avenue have loaded (once per session; cheap after that). */
export function onCanvasFontsReady(paint: () => void) {
  if (typeof document === 'undefined' || !document.fonts) return;
  fontsReady ??= Promise.all([
    document.fonts.load('500 20px "DM Sans Variable"'),
    document.fonts.load('600 20px "DM Sans Variable"'),
    document.fonts.load('400 20px "Orange Avenue"'),
  ]).catch(() => undefined);
  fontsReady.then(paint);
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** Dispose a list of geometries / materials / textures on unmount. */
export function useDispose(items: { dispose: () => void }[]) {
  useEffect(() => () => items.forEach((x) => x.dispose()), [items]);
}

/** A circle as a line (for drawRange "drawing" animations). */
export function useCircleLine(radius: number, segments: number, color: string, opacity = 1) {
  const line = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    return new THREE.Line(g, m);
  }, [radius, segments, color, opacity]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    },
    [line],
  );
  return line;
}

/** Sets scale/visibility for an exhibit from a 0..1 presence weight. */
export function applyPresence(obj: THREE.Object3D, w: number, base = 1) {
  const e = w * w * (3 - 2 * w);
  obj.visible = e > 0.003;
  obj.scale.setScalar(Math.max(0.0001, e * base));
}
