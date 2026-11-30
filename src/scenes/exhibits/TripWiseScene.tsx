import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../personal/config';
import { fitSlot, smooth, weights } from '../personal/rig';
import { BlobShadow } from '../personal/CricketBall';
import { applyPresence, useDispose, type RigRef } from './common';

/** Terrain footprint and relief (local units). */
const TW = 3.0;
const TD = 1.9;
/** Relief above the slab: always ≥ 0 so the base never shows through the valleys. */
const relief = (x: number, z: number) =>
  0.32 + 0.17 * Math.sin(1.6 * x + 0.5) * Math.cos(1.3 * z) + 0.09 * Math.sin(3 * x + 2 * z) + 0.05 * Math.cos(4 * z - x);
const edgeFall = (x: number, z: number) =>
  Math.max(0, Math.min(1, (TW / 2 - Math.abs(x)) * 3) * Math.min(1, (TD / 2 - Math.abs(z)) * 3));
const height = (x: number, z: number) => relief(x, z) * edgeFall(x, z);

/** Itinerary stops, in visiting order, on the tile. */
const STOPS: [number, number][] = [
  [-1.15, 0.55],
  [-0.55, -0.25],
  [0.1, 0.38],
  [0.68, -0.38],
  [1.15, 0.25],
];

/**
 * TripWise: a ceramic terrain tile. A day-by-day route draws itself from stop to
 * stop (itinerary scheduling), each stop rises as the route reaches it, and a map
 * pin hovers over the destination. Decorative: no real place or price is implied.
 */
export function TripWiseScene({ rig, anchor, scale }: { rig: RigRef; anchor: [number, number, number]; scale: number }) {
  const root = useRef<THREE.Group>(null!);
  const tile = useRef<THREE.Group>(null!);
  const pin = useRef<THREE.Group>(null!);
  const stops = useRef<THREE.Group[]>([]);

  const res = useMemo(() => {
    // relief with a soft falloff at the edges, so the tile reads as a sculpted slab
    const terrain = new THREE.PlaneGeometry(TW, TD, 72, 46).rotateX(-Math.PI / 2);
    const pos = terrain.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, height(x, z));
    }
    terrain.computeVertexNormals();
    // contour lines across the relief, like a topographic map
    const contourPts: number[] = [];
    for (let k = 0; k < 9; k++) {
      const z = -TD / 2 + 0.1 + (k / 8) * (TD - 0.2);
      for (let j = 0; j < 80; j++) {
        const x0 = -TW / 2 + 0.08 + (j / 80) * (TW - 0.16);
        const x1 = -TW / 2 + 0.08 + ((j + 1) / 80) * (TW - 0.16);
        contourPts.push(x0, height(x0, z) + 0.006, z, x1, height(x1, z) + 0.006, z);
      }
    }
    const contours = new THREE.BufferGeometry();
    contours.setAttribute('position', new THREE.Float32BufferAttribute(contourPts, 3));

    const routeCurve = new THREE.CatmullRomCurve3(STOPS.map(([x, z]) => new THREE.Vector3(x, height(x, z) + 0.04, z)), false, 'centripetal');
    const route = new THREE.TubeGeometry(routeCurve, 220, 0.017, 8, false);

    const head = new THREE.SphereGeometry(0.17, 40, 28);
    const tip = new THREE.ConeGeometry(0.17, 0.36, 40, 1, true).rotateX(Math.PI).translate(0, -0.18, 0);
    return {
      terrain,
      contours,
      route,
      routeCurve,
      slab: new THREE.BoxGeometry(TW, 0.12, TD).translate(0, -0.061, 0),
      stem: new THREE.CylinderGeometry(0.01, 0.01, 0.22, 8).translate(0, 0.11, 0),
      stopHead: new THREE.SphereGeometry(0.045, 20, 14),
      head,
      tip,
      dot: new THREE.SphereGeometry(0.06, 20, 14),
      mats: {
        ceramic: new THREE.MeshPhysicalMaterial({ color: '#F1F3F6', roughness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
        slab: new THREE.MeshStandardMaterial({ color: PALETTE.silver, metalness: 0.7, roughness: 0.3 }),
        contour: new THREE.LineBasicMaterial({ color: '#AEB6C1', transparent: true, opacity: 0.55, depthWrite: false }),
        route: new THREE.MeshBasicMaterial({ color: PALETTE.blue, toneMapped: false }),
        chrome: new THREE.MeshStandardMaterial({ color: '#E6EAF0', metalness: 1, roughness: 0.1 }),
        stop: new THREE.MeshPhysicalMaterial({ color: '#2A2E35', roughness: 0.3, clearcoat: 1 }),
        pin: new THREE.MeshPhysicalMaterial({ color: PALETTE.red, roughness: 0.25, clearcoat: 1 }),
        white: new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.3, clearcoat: 1 }),
      },
    };
  }, []);
  useDispose(
    useMemo(
      () => [res.terrain, res.contours, res.route, res.slab, res.stem, res.stopHead, res.head, res.tip, res.dot, ...Object.values(res.mats)],
      [res],
    ),
  );

  const stopU = useMemo(() => {
    // where along the route each stop sits (0..1)
    const pts = res.routeCurve.getSpacedPoints(400);
    return STOPS.map(([x, z]) => {
      let best = 0;
      let bd = Infinity;
      pts.forEach((p, i) => {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < bd) {
          bd = d;
          best = i / 400;
        }
      });
      return best;
    });
  }, [res]);
  const indexCount = res.route.index!.count;
  const last = STOPS[STOPS.length - 1];

  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    const s = r.ex;
    const w = weights.tripwise(s);
    const fit = r.slot.on ? fitSlot(r, 'tripwise') : null;
    const sc = fit ? fit.s : scale;
    applyPresence(root.current, w * r.chapter, sc);
    if (!root.current.visible) return;
    root.current.position.set(fit ? fit.x : anchor[0], (fit ? fit.y : anchor[1]) + (1 - w) * -0.3 * sc, fit ? 0 : anchor[2]);

    // The tile turns slowly toward the viewer as the project settles.
    tile.current.rotation.y = THREE.MathUtils.damp(tile.current.rotation.y, -0.5 + (s - 5.6) * 0.55 + r.time * 0.03 + r.pointer.x * 0.12, 3, dt);
    tile.current.rotation.x = 0.72 + r.pointer.y * 0.05;

    // Route draws itself; each stop rises as the route reaches it.
    const draw = smooth((s - 5.7) / 0.42);
    res.route.setDrawRange(0, Math.floor((indexCount / 6) * draw) * 6);
    stops.current.forEach((g, i) => {
      if (!g) return;
      const k = smooth((draw - stopU[i] + 0.04) / 0.08);
      g.scale.set(1, Math.max(0.001, k), 1);
    });
    // Destination pin drops in once the route arrives, then bobs.
    const arrive = smooth((draw - 0.85) / 0.15);
    pin.current.position.y = height(last[0], last[1]) + 0.62 + (1 - arrive) * 0.5 + Math.sin(r.time * 1.4) * 0.03;
    pin.current.rotation.y = r.time * 0.6;
    pin.current.scale.setScalar(Math.max(0.001, arrive));
  });

  return (
    <group ref={root} visible={false}>
      <group ref={tile}>
        <mesh geometry={res.terrain} material={res.mats.ceramic} />
        <mesh geometry={res.slab} material={res.mats.slab} />
        <lineSegments geometry={res.contours} material={res.mats.contour} />
        <mesh geometry={res.route} material={res.mats.route} />
        {STOPS.map(([x, z], i) => (
          <group
            key={i}
            position={[x, height(x, z) + 0.02, z]}
            ref={(el) => {
              if (el) stops.current[i] = el;
            }}
          >
            <mesh geometry={res.stem} material={res.mats.chrome} />
            <mesh geometry={res.stopHead} material={i === STOPS.length - 1 ? res.mats.pin : res.mats.stop} position={[0, 0.24, 0]} />
          </group>
        ))}
        <group ref={pin} position={[last[0], 0.8, last[1]]}>
          <mesh geometry={res.head} material={res.mats.pin} />
          <mesh geometry={res.tip} material={res.mats.pin} />
          <mesh geometry={res.dot} material={res.mats.white} position={[0, 0, 0.13]} />
        </group>
      </group>
      <BlobShadow position={[0, -0.75, 0]} scale={[3.6, 1, 2.2]} opacity={0.12} />
    </group>
  );
}
