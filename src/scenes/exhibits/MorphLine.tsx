import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../personal/config';
import { fitSlot, smooth, weights } from '../personal/rig';
import { useDispose, type RigRef } from './common';

const N = 220;
const TILT = 0.5; // circuit plane tipped toward the camera

/** A point on the stylised circuit (exhibit-local units). `th` runs 0..2π. */
export function circuitPoint(th: number, out: THREE.Vector3) {
  const r = 1 + 0.17 * Math.sin(3 * th) + 0.07 * Math.cos(5 * th + 1);
  const x = 1.55 * r * Math.cos(th);
  const z = 1.0 * r * Math.sin(th);
  const y = -0.62;
  return out.set(x, y * Math.cos(TILT) - z * Math.sin(TILT) * 0.6, y * Math.sin(TILT) + z * Math.cos(TILT));
}

/**
 * The continuous thread of the exhibition. One set of points that is
 * an audio waveform (Meeting Scribe) → a racing circuit (F1 Principal)
 * → a connected ring of data points (Cricket Performance Intelligence).
 */
export function MorphLine({ rig, anchor, scale }: { rig: RigRef; anchor: [number, number, number]; scale: number }) {
  const root = useRef<THREE.Group>(null!);

  const { main, echo, dots, mats, circuit, data } = useMemo(() => {
    const mk = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      return g;
    };
    const mats = {
      main: new THREE.LineBasicMaterial({ color: PALETTE.blue, transparent: true, opacity: 1, depthWrite: false }),
      echo: new THREE.LineBasicMaterial({ color: '#9AA6B6', transparent: true, opacity: 0.6, depthWrite: false }),
      dots: new THREE.PointsMaterial({ color: '#2F6BF0', size: 5, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }),
    };
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.ceil(N / 10) * 3), 3));

    // Static targets.
    const circuit = new Float32Array(N * 3);
    const data = new Float32Array(N * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const th = (i / (N - 1)) * Math.PI * 2;
      circuitPoint(th, v);
      circuit[i * 3] = v.x;
      circuit[i * 3 + 1] = v.y;
      circuit[i * 3 + 2] = v.z;
      const h = 0.5 + 0.3 * Math.sin(th * 7) + 0.2 * Math.cos(th * 11 + 1.3);
      const rr = 1.22 + 0.22 * h;
      data[i * 3] = Math.cos(th) * rr;
      data[i * 3 + 1] = 0.1 + Math.sin(th) * rr;
      data[i * 3 + 2] = -0.1;
    }
    return { main: new THREE.Line(mk(), mats.main), echo: new THREE.Line(mk(), mats.echo), dots: new THREE.Points(dotGeo, mats.dots), mats, circuit, data };
  }, []);
  useDispose(useMemo(() => [main.geometry, echo.geometry, dots.geometry, ...Object.values(mats)], [main, echo, dots, mats]));

  useFrame(() => {
    const r = rig.current;
    if (!r) return;
    const s = r.ex; // wheel-driven exhibit position (see rig.ts)
    const w = weights.line(s) * r.chapter;
    root.current.visible = w > 0.003;
    if (!root.current.visible) return;
    const a = smooth((s - 3.05) / 0.85); // wave → circuit
    const b = smooth((s - 4.3) / 0.7); // circuit → data
    // Follow whichever object the line currently belongs to (each has its own visual centre).
    let sc = scale;
    if (r.slot.on) {
      const m = fitSlot(r, 'scribe');
      const f = fitSlot(r, 'f1');
      const c = fitSlot(r, 'cricket');
      const mix = (k: 's' | 'y') => m[k] + (f[k] - m[k]) * a + (c[k] - f[k]) * b;
      sc = mix('s');
      root.current.position.set(r.slot.x, mix('y'), 0);
    } else root.current.position.set(...anchor);
    root.current.scale.setScalar(sc);
    const docs = weights.scribeDocs(s);
    const pm = main.geometry.attributes.position as THREE.BufferAttribute;
    const pe = echo.geometry.attributes.position as THREE.BufferAttribute;
    const pd = dots.geometry.attributes.position as THREE.BufferAttribute;
    const t = r.time;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      // waveform: enveloped, travelling, expanding as the minutes assemble
      const x = -2.0 + u * 4.0;
      const env = Math.exp(-(x * x) / (1.1 + docs * 1.4));
      const amp = (0.28 + docs * 0.14) * env * (0.65 + 0.35 * Math.sin(t * 1.7 + x * 2.1));
      const wy = 0.62 + amp * Math.sin(x * 9 - t * 3.2);
      const wyE = 0.62 + amp * 0.7 * Math.sin(x * 9 - t * 3.2 + 1.2);
      let px = x;
      let py = wy;
      let pz = -0.15;
      // circuit (and a slow lap shimmer)
      px += (circuit[i * 3] - px) * a;
      py += (circuit[i * 3 + 1] - py) * a;
      pz += (circuit[i * 3 + 2] - pz) * a;
      // data ring
      px += (data[i * 3] - px) * b;
      py += (data[i * 3 + 1] - py) * b;
      pz += (data[i * 3 + 2] - pz) * b;
      pm.setXYZ(i, px, py, pz);
      // echo: offset copy — second waveform, outer track edge, inner data ring
      const k = 1 + 0.07 * a * (1 - b) - 0.12 * b;
      const ey = (wyE - wy) * (1 - a);
      pe.setXYZ(i, px * k, (py - 0.1 * b) * k + 0.1 * b + ey, pz);
      if (i % 10 === 0) pd.setXYZ(i / 10, px, py, pz);
    }
    pm.needsUpdate = true;
    pe.needsUpdate = true;
    pd.needsUpdate = true;
    mats.main.opacity = w;
    mats.echo.opacity = w * 0.55;
    mats.dots.opacity = w * (0.35 * a + 0.65 * b);
  });

  return (
    <group ref={root} visible={false}>
      <primitive object={main} />
      <primitive object={echo} />
      <primitive object={dots} />
    </group>
  );
}
