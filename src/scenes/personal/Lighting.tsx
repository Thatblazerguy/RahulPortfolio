import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, type InstallationConfig } from './config';
import { passVertex, studioBackdropFragment } from './shaders';
import type { Rig } from './rig';

/**
 * Bright product-studio environment for reflections: off-white room,
 * large softboxes, and a few graphite flags so chrome keeps contrast.
 */
export function StudioLight({ config, rig }: { config: InstallationConfig['lighting']; rig: React.RefObject<Rig> }) {
  const { gl, scene } = useThree();
  const key = useRef<THREE.DirectionalLight>(null!);

  useEffect(() => {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#C9CED6');
    const add = (color: string, k: number, pos: [number, number, number], scale: [number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.scale.set(scale[0], scale[1], 1);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    add('#ffffff', 1.7, [0, 6, 1], [12, 3]); // overhead softbox
    add('#ffffff', 1.3, [-7, 1.5, 3], [3, 8]); // key strip
    add('#f2f5ff', 1.3, [7, 1, 2], [2.5, 7]); // fill strip
    add('#2B3038', 1, [0, -5, 2], [14, 3]); // floor flag (dark) for chrome contrast
    add('#3A404A', 1, [5, 0, -6], [3, 8]);
    add('#4C83F7', 0.8, [-4, -1, -6], [1, 6]); // faint blue kicker
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = config.env;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
      room.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    };
  }, [gl, scene, config.env]);

  // Key light drifts gently with the pointer — lighting direction shifts, nothing jumps.
  useFrame((_, dt) => {
    const r = rig.current;
    if (!r) return;
    key.current.position.x = THREE.MathUtils.damp(key.current.position.x, -4 + r.pointer.x * 2, 2, dt);
    key.current.position.y = THREE.MathUtils.damp(key.current.position.y, 6 + r.pointer.y * 1.2, 2, dt);
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#DDE2E8', config.fill]} />
      <directionalLight ref={key} position={[-4, 6, 6]} intensity={config.key} color="#ffffff" />
      <directionalLight position={[5, 2, -4]} intensity={0.6} color={config.rimColor} />
    </>
  );
}

/** Screen-filling studio sweep behind everything. */
export function StudioBackdrop({ rig }: { rig: React.RefObject<Rig> }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: passVertex,
        fragmentShader: studioBackdropFragment,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(PALETTE.bg) },
          uBottom: { value: new THREE.Color(PALETTE.bg2) },
          uLine: { value: new THREE.Color(PALETTE.silver) },
          uLight: { value: new THREE.Vector2() },
        },
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    if (rig.current) mat.uniforms.uLight.value.set(rig.current.pointer.x, rig.current.pointer.y);
  });
  return (
    <mesh position={[0, 0, -9]} material={mat} renderOrder={-1}>
      <planeGeometry args={[34, 20]} />
    </mesh>
  );
}
