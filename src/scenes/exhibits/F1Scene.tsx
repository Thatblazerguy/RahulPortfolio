import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../personal/config';
import { fitSlot, smooth, weights } from '../personal/rig';
import { CarModel } from '../personal/RaceCar';
import { circuitPoint } from './MorphLine';
import { MONO, applyPresence, canvasTexture, makeGlass, roundRect, useDispose, type RigRef } from './common';

/** A telemetry sheet: speed and throttle traces with sector bands. Decorative — no data claims. */
function drawTelemetry() {
  const W = 900;
  const H = 520;
  return canvasTexture(W, H, (g) => {
    roundRect(g, 3, 3, W - 6, H - 6, 30);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(195,203,213,0.9)';
    g.stroke();
    g.font = `600 24px ${MONO}`;
    g.fillStyle = '#68717D';
    g.fillText('TELEMETRY', 40, 58);
    g.fillStyle = PALETTE.blue;
    g.fillText('● LIVE', W - 150, 58);
    // sector bands
    const x0 = 40;
    const x1 = W - 40;
    const thirds = [0, 0.36, 0.7, 1];
    ['S1', 'S2', 'S3'].forEach((s, i) => {
      const a = x0 + (x1 - x0) * thirds[i];
      const b = x0 + (x1 - x0) * thirds[i + 1];
      g.fillStyle = i % 2 ? 'rgba(195,203,213,0.18)' : 'rgba(84,139,255,0.05)';
      g.fillRect(a, 90, b - a, H - 140);
      g.font = `500 20px ${MONO}`;
      g.fillStyle = '#8A93A0';
      g.fillText(s, a + 10, 116);
    });
    const trace = (fn: (u: number) => number, top: number, height: number, color: string, width: number) => {
      g.beginPath();
      for (let i = 0; i <= 200; i++) {
        const u = i / 200;
        const x = x0 + (x1 - x0) * u;
        const y = top + height * (1 - fn(u));
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    };
    const speed = (u: number) => 0.55 + 0.4 * Math.sin(u * 13) * Math.sin(u * 3.1 + 0.4) + 0.05 * Math.sin(u * 40);
    trace(speed, 140, 190, PALETTE.blue, 4);
    trace((u) => (Math.sin(u * 13 + 0.3) > -0.2 ? 0.9 : 0.15), 360, 90, PALETTE.red, 3);
    g.font = `500 20px ${MONO}`;
    g.fillStyle = '#68717D';
    g.fillText('SPEED', x0, H - 34);
    g.fillStyle = PALETTE.red;
    g.fillText('THROTTLE', x0 + 120, H - 34);
  });
}

export function F1Scene({ rig, anchor, scale, detail }: { rig: RigRef; anchor: [number, number, number]; scale: number; detail: number }) {
  const root = useRef<THREE.Group>(null!);
  const car = useRef<THREE.Group>(null!);
  const panel = useRef<THREE.Group>(null!);
  const markers = useRef<THREE.Group[]>([]);

  const res = useMemo(() => {
    const tex = drawTelemetry();
    return {
      tex,
      panelMat: new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
      glass: makeGlass('#F7FAFF', 0.24),
      plane: new THREE.PlaneGeometry(1, 1),
      pylon: new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8),
      cap: new THREE.SphereGeometry(0.04, 16, 12),
      mats: [PALETTE.blue, PALETTE.red, '#AEB6C1'].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, metalness: 0.2 })),
    };
  }, []);
  useDispose(useMemo(() => [res.tex, res.panelMat, res.glass, res.plane, res.pylon, res.cap, ...res.mats], [res]));

  const sectorPos = useMemo(() => [0.15, 0.48, 0.8].map((u) => circuitPoint(u * Math.PI * 2, new THREE.Vector3())), []);

  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    const s = r.ex; // wheel-driven exhibit position (see rig.ts)
    const w = weights.f1(s);
    const fit = r.slot.on ? fitSlot(r, 'f1') : null;
    const sc = fit ? fit.s : scale;
    const ax = fit ? fit.x : anchor[0];
    const ay = fit ? fit.y : anchor[1];
    const az = r.slot.on ? 0 : anchor[2];
    applyPresence(root.current, w * r.chapter, sc);
    if (!root.current.visible) return;
    root.current.position.set(ax, ay + (1 - w) * -0.3 * sc, az);
    // The camera "travels" around the car: scroll drives a three-quarter orbit.
    const orbit = -0.95 + (s - 3.4) * 1.5 + r.time * 0.03 + r.pointer.x * 0.15;
    car.current.rotation.y = THREE.MathUtils.damp(car.current.rotation.y, orbit, 4, dt);
    car.current.rotation.x = 0.05 + r.pointer.y * 0.04;
    // Telemetry and sector markers emerge once the car has arrived.
    const detailIn = smooth((s - 3.75) / 0.35);
    panel.current.scale.set(1.75 * detailIn + 0.001, 1.01 * detailIn + 0.001, 1);
    panel.current.position.y = 1.15 + Math.sin(r.time * 0.6) * 0.02;
    markers.current.forEach((m, i) => {
      if (!m) return;
      const k = smooth((detailIn - i * 0.15) / 0.5);
      m.scale.set(1, k + 0.001, 1);
    });
  });

  return (
    <group ref={root} visible={false}>
      <group ref={car} position={[0, -0.5, 0.05]}>
        <group scale={0.46}>
          <CarModel detail={detail} rig={rig} />
        </group>
      </group>
      <group ref={panel} position={[-0.6, 1.15, -0.9]} rotation={[0, 0.18, 0]}>
        <mesh geometry={res.plane} material={res.glass} scale={[1.03, 1.05, 1]} position={[0, 0, -0.01]} />
        <mesh geometry={res.plane} material={res.panelMat} />
      </group>
      {sectorPos.map((p, i) => (
        <group
          key={i}
          position={p}
          ref={(el) => {
            if (el) markers.current[i] = el;
          }}
        >
          <mesh geometry={res.pylon} material={res.mats[i]} position={[0, 0.25, 0]} />
          <mesh geometry={res.cap} material={res.mats[i]} position={[0, 0.5, 0]} />
        </group>
      ))}
    </group>
  );
}
