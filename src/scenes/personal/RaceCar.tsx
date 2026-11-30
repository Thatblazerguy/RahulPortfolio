import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, type InstallationConfig } from './config';
import { BlobShadow } from './CricketBall';
import type { Rig } from './rig';

/** Rounded box via extrude + bevel (keeps silhouettes soft and sculptural). */
function roundedBox(w: number, h: number, d: number, r: number, seg = 3) {
  const s = new THREE.Shape();
  const x = -w / 2 + r,
    y = -h / 2 + r,
    W = w - 2 * r,
    H = h - 2 * r;
  s.moveTo(x, y);
  s.lineTo(x + W, y);
  s.lineTo(x + W, y + H);
  s.lineTo(x, y + H);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  return g;
}

/** Side-profile monocoque: nose → cockpit → engine cover → tail. Length ≈ 4.6 on X. */
function bodyGeometry(detail: number) {
  const s = new THREE.Shape();
  s.moveTo(-2.15, 0.12);
  s.lineTo(1.0, 0.12);
  s.bezierCurveTo(1.25, 0.12, 1.3, 0.2, 1.3, 0.24);
  s.bezierCurveTo(1.1, 0.34, 0.75, 0.4, 0.55, 0.42); // nose blending into chassis
  s.lineTo(0.25, 0.46);
  s.bezierCurveTo(0.12, 0.55, -0.05, 0.56, -0.25, 0.55); // cockpit rim
  s.bezierCurveTo(-0.45, 0.82, -0.7, 0.86, -0.85, 0.82); // airbox
  s.bezierCurveTo(-1.3, 0.62, -1.8, 0.42, -2.15, 0.36); // engine cover sweep
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: Math.round(3 + 4 * detail),
    curveSegments: Math.round(10 + 14 * detail),
  });
  g.translate(0, 0, -0.17);
  return g;
}

/** The car itself: geometry, materials and rolling wheels. Callers own the transform. */
export function CarModel({ detail, rig, shadow = true }: { detail: number; rig: React.RefObject<Rig>; shadow?: boolean }) {
  const wheels = useRef<THREE.Group[]>([]);

  const m = useMemo(
    () => ({
      ceramic: new THREE.MeshPhysicalMaterial({ color: '#E4E7EC', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
      alu: new THREE.MeshStandardMaterial({ color: PALETTE.silver, metalness: 1, roughness: 0.32 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#E6EAF0', metalness: 1, roughness: 0.08 }),
      tyre: new THREE.MeshStandardMaterial({ color: '#2A2E35', roughness: 0.78 }),
      blue: new THREE.MeshPhysicalMaterial({ color: PALETTE.blue, roughness: 0.3, clearcoat: 1 }),
      red: new THREE.MeshPhysicalMaterial({ color: PALETTE.red, roughness: 0.35, clearcoat: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: '#3A404A', roughness: 0.5, metalness: 0.3 }),
    }),
    [],
  );

  const g = useMemo(() => {
    const radial = Math.round(20 + 28 * detail);
    return {
      body: bodyGeometry(detail),
      nose: new THREE.CylinderGeometry(0.06, 0.15, 1.15, radial, 1).rotateZ(Math.PI / 2),
      floor: roundedBox(3.1, 0.035, 1.42, 0.015, 2),
      pod: roundedBox(1.35, 0.3, 0.38, 0.12, Math.round(2 + 3 * detail)),
      wingMain: roundedBox(0.34, 0.03, 1.9, 0.012, 2),
      wingFlap: roundedBox(0.2, 0.025, 1.8, 0.01, 2),
      endplate: roundedBox(0.42, 0.26, 0.022, 0.008, 2),
      rearMain: roundedBox(0.3, 0.035, 1.34, 0.012, 2),
      rearPlate: roundedBox(0.5, 0.5, 0.022, 0.01, 2),
      pylon: roundedBox(0.12, 0.42, 0.04, 0.015, 2),
      halo: new THREE.TorusGeometry(0.26, 0.022, 10, Math.round(24 + 24 * detail), Math.PI),
      haloStrut: new THREE.CylinderGeometry(0.018, 0.024, 0.2, 10),
      tyre: new THREE.CylinderGeometry(0.33, 0.33, 0.36, radial, 1).rotateX(Math.PI / 2),
      tyreRear: new THREE.CylinderGeometry(0.35, 0.35, 0.44, radial, 1).rotateX(Math.PI / 2),
      rim: new THREE.CylinderGeometry(0.2, 0.2, 0.38, radial, 1).rotateX(Math.PI / 2),
      rimRear: new THREE.CylinderGeometry(0.21, 0.21, 0.46, radial, 1).rotateX(Math.PI / 2),
      stripe: roundedBox(1.6, 0.012, 0.06, 0.004, 1),
      arm: new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6).rotateX(Math.PI / 2),
    };
  }, [detail]);

  useEffect(
    () => () => {
      Object.values(g).forEach((x) => x.dispose());
      Object.values(m).forEach((x) => x.dispose());
    },
    [g, m],
  );

  useFrame(() => {
    const r = rig.current;
    if (!r) return;
    const roll = r.time * 0.6;
    wheels.current.forEach((w) => w && (w.rotation.z = -roll));
  });

  const wheel = (pos: [number, number, number], rear: boolean, i: number) => (
    <group
      key={i}
      position={pos}
      ref={(el) => {
        if (el) wheels.current[i] = el;
      }}
    >
      <mesh geometry={rear ? g.tyreRear : g.tyre} material={m.tyre} />
      <mesh geometry={rear ? g.rimRear : g.rim} material={m.chrome} />
    </group>
  );

  return (
    <>
      <group position={[0, 0.02, 0]}>
        <mesh geometry={g.body} material={m.ceramic} />
        <mesh geometry={g.nose} material={m.ceramic} position={[1.85, 0.2, 0]} />
        <mesh geometry={g.floor} material={m.dark} position={[-0.35, 0.09, 0]} />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={g.pod} material={m.ceramic} position={[-0.55, 0.3, s * 0.42]} />
        ))}
        {/* accent stripe along the spine */}
        <mesh geometry={g.stripe} material={m.blue} position={[0.25, 0.58, 0]} rotation={[0, 0, -0.08]} />

        {/* front wing: two elements + endplates */}
        <mesh geometry={g.wingMain} material={m.ceramic} position={[2.25, 0.06, 0]} />
        <mesh geometry={g.wingFlap} material={m.alu} position={[2.1, 0.12, 0]} rotation={[0, 0, 0.18]} />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={g.endplate} material={m.red} position={[2.2, 0.14, s * 0.96]} />
        ))}

        {/* rear wing: main plane, flap, endplates, pylon */}
        <mesh geometry={g.rearMain} material={m.ceramic} position={[-2.25, 0.86, 0]} />
        <mesh geometry={g.rearMain} material={m.alu} position={[-2.12, 0.97, 0]} rotation={[0, 0, 0.32]} scale={[0.75, 1, 1]} />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={g.rearPlate} material={m.ceramic} position={[-2.2, 0.82, s * 0.68]} />
        ))}
        <mesh geometry={g.pylon} material={m.blue} position={[-2.08, 0.6, 0]} />

        {/* halo */}
        <mesh geometry={g.halo} material={m.chrome} position={[-0.05, 0.62, 0]} rotation={[Math.PI / 2, 0, -Math.PI / 2]} />
        <mesh geometry={g.haloStrut} material={m.chrome} position={[0.24, 0.6, 0]} rotation={[0, 0, -0.5]} />

        {/* suspension arms */}
        {[1.5, -1.62].map((x) => [-1, 1].map((s) => <mesh key={`${x}${s}`} geometry={g.arm} material={m.alu} position={[x, 0.28, s * 0.42]} />))}

        {wheel([1.5, 0.33, 0.78], false, 0)}
        {wheel([1.5, 0.33, -0.78], false, 1)}
        {wheel([-1.62, 0.35, 0.8], true, 2)}
        {wheel([-1.62, 0.35, -0.8], true, 3)}
      </group>
      {shadow && <BlobShadow position={[0, 0.005, 0]} scale={[5.6, 1, 2.6]} opacity={0.2} />}
    </>
  );
}

type Props = { config: InstallationConfig['objects']['car']; detail: number; rig: React.RefObject<Rig> };

/** Hero placement: the car swings toward profile as the hero scrolls. */
export function RaceCar({ config, detail, rig }: Props) {
  const root = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    const p = r.progress;
    const [x, y, z] = config.position;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, config.yaw + p * 0.42 + r.pointer.x * 0.05, 3, dt);
    root.current.position.x = THREE.MathUtils.damp(root.current.position.x, x + p * 0.3, 3, dt);
    root.current.position.y = THREE.MathUtils.damp(root.current.position.y, y + Math.sin(r.time * 0.5) * 0.02, 3, dt);
    root.current.position.z = THREE.MathUtils.damp(root.current.position.z, z + p * 0.25, 3, dt);
  });
  return (
    <group ref={root} scale={config.scale} rotation={[0.04, config.yaw, 0]}>
      <CarModel detail={detail} rig={rig} />
    </group>
  );
}
