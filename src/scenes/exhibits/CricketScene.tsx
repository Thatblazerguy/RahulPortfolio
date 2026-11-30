import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../personal/config';
import { fitSlot, smooth, weights } from '../personal/rig';
import { BallModel, BlobShadow } from '../personal/CricketBall';
import { applyPresence, useCircleLine, useDispose, type RigRef } from './common';

const BARS = 14;

/**
 * Cricket Performance Intelligence: the ball emerges from the data ring,
 * orbit arcs draw around it and a compact bar composition rises beneath.
 * Bars and arcs are abstract — no statistics are implied.
 */
export function CricketScene({ rig, anchor, scale, detail }: { rig: RigRef; anchor: [number, number, number]; scale: number; detail: number }) {
  const root = useRef<THREE.Group>(null!);
  const ball = useRef<THREE.Group>(null!);
  const spin = useRef<THREE.Group>(null);
  const bars = useRef<THREE.InstancedMesh>(null!);

  const arcA = useCircleLine(1.05, 160, '#AEB6C1', 0.9);
  const arcB = useCircleLine(1.18, 160, PALETTE.red, 0.85);
  const arcC = useCircleLine(1.32, 160, PALETTE.blue, 0.7);

  const res = useMemo(
    () => ({
      bar: new THREE.BoxGeometry(0.055, 1, 0.055).translate(0, 0.5, 0),
      barMat: new THREE.MeshPhysicalMaterial({ color: '#DCE1E8', metalness: 0.6, roughness: 0.25, clearcoat: 1 }),
      base: new THREE.CylinderGeometry(1.15, 1.15, 0.02, 96),
      baseMat: new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false }),
      heights: Array.from({ length: BARS }, (_, i) => 0.18 + 0.38 * (0.5 + 0.5 * Math.sin(i * 1.7 + 0.6) * Math.cos(i * 0.45))),
    }),
    [],
  );
  useDispose(useMemo(() => [res.bar, res.barMat, res.base, res.baseMat], [res]));

  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const red = useMemo(() => new THREE.Color(PALETTE.red), []);
  const silver = useMemo(() => new THREE.Color('#DCE1E8'), []);
  const colorsSet = useRef(false);

  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    const s = r.ex; // wheel-driven exhibit position (see rig.ts)
    const w = weights.cricket(s);
    const fit = r.slot.on ? fitSlot(r, 'cricket') : null;
    const es = fit ? fit.s : scale;
    const ax = fit ? fit.x : anchor[0];
    const ay = fit ? fit.y : anchor[1];
    const az = r.slot.on ? 0 : anchor[2];
    applyPresence(root.current, w * r.chapter, es);
    if (!root.current.visible) return;
    root.current.position.set(ax, ay + (1 - w) * 0.3 * es, az);

    // Ball: rotates, then turns its seam toward the viewer.
    if (spin.current) spin.current.rotation.y = THREE.MathUtils.damp(spin.current.rotation.y, r.time * 0.25 + (s - 4.4) * 2.4, 3, dt);
    ball.current.rotation.x = 0.15 + r.pointer.y * 0.08;
    ball.current.rotation.z = r.pointer.x * 0.08;
    ball.current.position.y = 0.1 + Math.sin(r.time * 0.7) * 0.03;

    // Statistical lines draw themselves around the ball.
    const draw = smooth((s - 4.55) / 0.5);
    [arcA, arcB, arcC].forEach((l, i) => {
      const k = smooth((draw - i * 0.15) / 0.7);
      l.geometry.setDrawRange(0, Math.floor(161 * k));
      l.rotation.z = r.time * (0.06 + i * 0.03) * (i % 2 ? -1 : 1);
    });

    // Compact performance composition rises beneath.
    const rise = smooth((s - 4.7) / 0.45);
    const im = bars.current;
    for (let i = 0; i < BARS; i++) {
      const a = -Math.PI * 0.85 + (i / (BARS - 1)) * Math.PI * 0.7;
      const k = smooth((rise - i * 0.03) / 0.6);
      v.set(Math.cos(a) * 1.05, -1.3, -Math.sin(a) * 1.05 * 0.6 + 0.1);
      q.identity();
      sc.set(1, Math.max(0.001, res.heights[i] * k), 1);
      m4.compose(v, q, sc);
      im.setMatrixAt(i, m4);
      if (!colorsSet.current) im.setColorAt(i, i === 9 ? red : silver);
    }
    colorsSet.current = true;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });

  return (
    <group ref={root} visible={false}>
      <group ref={ball} position={[0, 0.1, 0]} scale={0.72}>
        <BallModel detail={detail} spin={spin} />
      </group>
      <group position={[0, 0.1, 0]} rotation={[0.25, 0, 0]}>
        <primitive object={arcA} rotation={[0.9, 0.2, 0]} />
        <primitive object={arcB} rotation={[-0.35, 0.6, 0]} />
        <primitive object={arcC} rotation={[0.1, -0.2, 0]} />
      </group>
      <group rotation={[0.18, 0, 0]}>
        <mesh geometry={res.base} material={res.baseMat} position={[0, -1.31, 0.1]} />
        <instancedMesh ref={bars} args={[res.bar, res.barMat, BARS]} />
      </group>
      <BlobShadow position={[0, -1.33, 0.1]} scale={[2.4, 1, 2.4]} opacity={0.1} />
    </group>
  );
}
