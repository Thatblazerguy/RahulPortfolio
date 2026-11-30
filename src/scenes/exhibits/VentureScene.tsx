import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../personal/config';
import { fitSlot, smooth, weights } from '../personal/rig';
import { BlobShadow } from '../personal/CricketBall';
import { applyPresence, makeGlass, useDispose, type RigRef } from './common';

const R = 1.3; // radar radius
const AXES = 5; // the Gap Radar's five axes
/** Shape of the radar polygon (fractions of R). Decorative: not a real score. */
const SHAPE = [0.88, 0.56, 0.95, 0.62, 0.78];
const NODE_COLORS = ['#9AA3AF', PALETTE.blue, PALETTE.red];

const axisPoint = (i: number, r: number, out = new THREE.Vector3()) => {
  const a = Math.PI / 2 + (i / AXES) * Math.PI * 2;
  return out.set(Math.cos(a) * r, Math.sin(a) * r, 0);
};

/**
 * VentureScope: a glass "gap radar". Five axes and pentagon rings on a glass
 * disc, a radar shape that grows in, a sweep that turns, and three signal nodes
 * orbiting and feeding the centre (the multi-agent research pipeline).
 */
export function VentureScene({ rig, anchor, scale }: { rig: RigRef; anchor: [number, number, number]; scale: number }) {
  const root = useRef<THREE.Group>(null!);
  const disc = useRef<THREE.Group>(null!);
  const shape = useRef<THREE.Group>(null!);
  const sweep = useRef<THREE.Mesh>(null!);
  const nodes = useRef<THREE.Mesh[]>([]);

  const res = useMemo(() => {
    // pentagon rings + spokes
    const ringPts: number[] = [];
    const v = new THREE.Vector3();
    const w = new THREE.Vector3();
    for (const f of [0.25, 0.5, 0.75, 1]) {
      for (let i = 0; i < AXES; i++) {
        axisPoint(i, R * f, v);
        axisPoint(i + 1, R * f, w);
        ringPts.push(v.x, v.y, 0.012, w.x, w.y, 0.012);
      }
    }
    for (let i = 0; i < AXES; i++) {
      axisPoint(i, R, v);
      ringPts.push(0, 0, 0.012, v.x, v.y, 0.012);
    }
    const grid = new THREE.BufferGeometry();
    grid.setAttribute('position', new THREE.Float32BufferAttribute(ringPts, 3));

    // radar polygon, extruded into a glassy slab
    const s = new THREE.Shape();
    SHAPE.forEach((f, i) => {
      axisPoint(i, R * f, v);
      if (i === 0) s.moveTo(v.x, v.y);
      else s.lineTo(v.x, v.y);
    });
    s.closePath();
    const poly = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
    const edgePts = SHAPE.map((f, i) => axisPoint(i, R * f).setZ(0.14));
    const edge = new THREE.BufferGeometry().setFromPoints([...edgePts, edgePts[0]]);

    const feedGeos = NODE_COLORS.map(() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      return g;
    });

    return {
      grid,
      poly,
      edge,
      edgePts,
      feedGeos,
      base: new THREE.CylinderGeometry(R * 1.08, R * 1.08, 0.05, 96).rotateX(Math.PI / 2).translate(0, 0, -0.03),
      rim: new THREE.TorusGeometry(R * 1.08, 0.014, 10, 128),
      sweepGeo: new THREE.CircleGeometry(R, 48, 0, 0.55).translate(0, 0, 0.02),
      peak: new THREE.SphereGeometry(0.045, 20, 14),
      node: new THREE.SphereGeometry(0.09, 28, 20),
      hub: new THREE.CylinderGeometry(0.08, 0.08, 0.16, 32).rotateX(Math.PI / 2).translate(0, 0, 0.08),
      mats: {
        glass: makeGlass('#F5F8FF', 0.42),
        grid: new THREE.LineBasicMaterial({ color: '#AEB6C1', transparent: true, opacity: 0.7, depthWrite: false }),
        poly: new THREE.MeshPhysicalMaterial({ color: PALETTE.blue, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false }),
        edge: new THREE.LineBasicMaterial({ color: '#2F6BF0' }),
        chrome: new THREE.MeshStandardMaterial({ color: '#E6EAF0', metalness: 1, roughness: 0.1 }),
        sweep: new THREE.MeshBasicMaterial({ color: PALETTE.blue, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }),
        peak: new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.2, clearcoat: 1 }),
        nodes: NODE_COLORS.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, emissive: c, emissiveIntensity: 0.15 })),
        feeds: NODE_COLORS.map((c) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.6, depthWrite: false })),
      },
    };
  }, []);
  useDispose(
    useMemo(
      () => [
        res.grid,
        res.poly,
        res.edge,
        ...res.feedGeos,
        res.base,
        res.rim,
        res.sweepGeo,
        res.peak,
        res.node,
        res.hub,
        res.mats.glass,
        res.mats.grid,
        res.mats.poly,
        res.mats.edge,
        res.mats.chrome,
        res.mats.sweep,
        res.mats.peak,
        ...res.mats.nodes,
        ...res.mats.feeds,
      ],
      [res],
    ),
  );

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const lines = useMemo(() => res.feedGeos.map((g, i) => new THREE.Line(g, res.mats.feeds[i])), [res]);
  const edgeLine = useMemo(() => new THREE.Line(res.edge, res.mats.edge), [res]);

  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    const s = r.ex;
    const w = weights.venture(s);
    const fit = r.slot.on ? fitSlot(r, 'venture') : null;
    const sc = fit ? fit.s : scale;
    applyPresence(root.current, w * r.chapter, sc);
    if (!root.current.visible) return;
    root.current.position.set(fit ? fit.x : anchor[0], (fit ? fit.y : anchor[1]) + (1 - w) * 0.3 * sc, fit ? 0 : anchor[2]);

    // Disc tilts back like a console screen and turns slowly on its own axis.
    disc.current.rotation.x = THREE.MathUtils.damp(disc.current.rotation.x, -0.62 + r.pointer.y * 0.06, 3, dt);
    disc.current.rotation.y = THREE.MathUtils.damp(disc.current.rotation.y, 0.22 + r.pointer.x * 0.12, 3, dt);
    disc.current.rotation.z = (s - 6.6) * 0.5 + r.time * 0.04;

    // The radar shape grows in once the project settles.
    const grow = smooth((s - 6.8) / 0.45);
    shape.current.scale.setScalar(Math.max(0.001, grow));
    sweep.current.rotation.z = -r.time * 1.1;

    // Signal nodes orbit on tilted rings and feed lines into the hub.
    const feed = smooth((s - 6.9) / 0.4);
    for (let i = 0; i < NODE_COLORS.length; i++) {
      const m = nodes.current[i];
      if (!m) continue;
      const a = r.time * (0.35 + i * 0.12) + (i / NODE_COLORS.length) * Math.PI * 2;
      const rr = R * (1.32 + i * 0.07);
      m.position.set(Math.cos(a) * rr, Math.sin(a) * rr * 0.9, 0.25 + Math.sin(a * 2) * 0.12);
      // the feed line reaches out from the hub to the node as the project settles
      const pos = res.feedGeos[i].attributes.position as THREE.BufferAttribute;
      tmp.set(0, 0, 0.16).lerp(m.position, feed);
      pos.setXYZ(0, 0, 0, 0.16);
      pos.setXYZ(1, tmp.x, tmp.y, tmp.z);
      pos.needsUpdate = true;
    }
  });

  return (
    <group ref={root} visible={false}>
      <group ref={disc}>
        <mesh geometry={res.base} material={res.mats.glass} />
        <mesh geometry={res.rim} material={res.mats.chrome} />
        <lineSegments geometry={res.grid} material={res.mats.grid} />
        <mesh ref={sweep} geometry={res.sweepGeo} material={res.mats.sweep} />
        <mesh geometry={res.hub} material={res.mats.chrome} />
        <group ref={shape}>
          <mesh geometry={res.poly} material={res.mats.poly} />
          <primitive object={edgeLine} />
          {res.edgePts.map((p, i) => (
            <mesh key={i} geometry={res.peak} material={res.mats.peak} position={p} />
          ))}
        </group>
        {res.mats.nodes.map((m, i) => (
          <mesh
            key={i}
            geometry={res.node}
            material={m}
            ref={(el) => {
              if (el) nodes.current[i] = el;
            }}
          />
        ))}
        {lines.map((l, i) => (
          <primitive key={i} object={l} />
        ))}
      </group>
      <BlobShadow position={[0, -1.25, 0]} scale={[3.2, 1, 1.8]} opacity={0.1} />
    </group>
  );
}
