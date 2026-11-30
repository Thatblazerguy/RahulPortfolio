import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, type InstallationConfig } from './config';
import type { Rig } from './rig';

/** Ball geometry and materials only; `spin` exposes the inner group for rotation. */
export function BallModel({ detail, spin }: { detail: number; spin?: React.RefObject<THREE.Group | null> }) {
  const seg = Math.round(48 + 48 * detail);
  const stitchCount = Math.round(70 + 50 * detail);

  const shell = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#E9E9E6',
        roughness: 0.48,
        clearcoat: 0.7,
        clearcoatRoughness: 0.25,
        sheen: 0.4,
        sheenColor: new THREE.Color('#ffffff'),
      }),
    [],
  );
  const seamMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: PALETTE.red, roughness: 0.5, clearcoat: 0.3 }), []);
  const stitchMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#C24E4E', roughness: 0.6 }), []);
  const quarterMat = useMemo(() => new THREE.MeshStandardMaterial({ color: PALETTE.silver, roughness: 0.4, metalness: 0.6 }), []);

  // Two stitch rows either side of the seam great-circle.
  const stitches = useMemo(() => {
    const geo = new THREE.BoxGeometry(0.075, 0.016, 0.022);
    const mesh = new THREE.InstancedMesh(geo, stitchMat, stitchCount * 2);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    let n = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < stitchCount; i++) {
        const a = (i / stitchCount) * Math.PI * 2;
        const lat = side * 0.075;
        const p = new THREE.Vector3(Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat)).multiplyScalar(1.012);
        // orient: tangent along seam, tilted ±35° like hand stitching
        e.set(0, -a - Math.PI / 2, side * 0.6);
        q.setFromEuler(e);
        m.compose(p, q, new THREE.Vector3(1, 1, 1));
        mesh.setMatrixAt(n++, m);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }, [stitchCount, stitchMat]);

  useEffect(
    () => () => {
      stitches.geometry.dispose();
      [shell, seamMat, stitchMat, quarterMat].forEach((x) => x.dispose());
    },
    [stitches, shell, seamMat, stitchMat, quarterMat],
  );

  return (
    <group rotation={[0.45, 0, 0.32]}>
      <group ref={spin}>
        <mesh material={shell}>
          <sphereGeometry args={[1, seg, Math.round(seg * 0.7)]} />
        </mesh>
        <mesh material={seamMat} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.0, 0.035, 12, seg * 2]} />
        </mesh>
        <primitive object={stitches} />
        {/* quarter seams: perpendicular arcs, one per hemisphere */}
        {[0.1 * Math.PI, 1.1 * Math.PI].map((rz) => (
          <mesh key={rz} material={quarterMat} rotation={[0, 0, rz]}>
            <torusGeometry args={[1.003, 0.005, 6, seg, Math.PI * 0.8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

type Props = { config: InstallationConfig['objects']['ball']; detail: number; rig: React.RefObject<Rig> };

/** Hero placement: drifts up and toward the viewer, slow spin on a tilted axis. */
export function CricketBall({ config, detail, rig }: Props) {
  const root = useRef<THREE.Group>(null!);
  const spin = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    const p = r.progress;
    // Scroll: drifts up and slightly toward the viewer; slow spin on a tilted axis.
    const [x, y, z] = config.position;
    root.current.position.x = THREE.MathUtils.damp(root.current.position.x, x - p * 0.25 + r.pointer.x * 0.06, 3, dt);
    root.current.position.y = THREE.MathUtils.damp(root.current.position.y, y + p * 0.3 + Math.sin(r.time * 0.6) * 0.04 + r.pointer.y * 0.04, 3, dt);
    root.current.position.z = THREE.MathUtils.damp(root.current.position.z, z + p * 0.35, 3, dt);
    spin.current.rotation.y = r.time * 0.22 + p * 1.2;
  });

  return (
    <group ref={root} scale={config.radius}>
      <BallModel detail={detail} spin={spin} />
      {/* soft contact shadow below the floating ball */}
      <BlobShadow position={[0, -1.75, 0]} scale={[2.4, 1, 2.4]} opacity={0.12} />
    </group>
  );
}

let shadowTex: THREE.CanvasTexture | null = null;
function getShadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(40,46,56,1)');
  grad.addColorStop(0.5, 'rgba(40,46,56,0.35)');
  grad.addColorStop(1, 'rgba(40,46,56,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

export function BlobShadow({ position, scale, opacity }: { position: [number, number, number]; scale: [number, number, number]; opacity: number }) {
  const tex = useMemo(getShadowTexture, []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={scale} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
