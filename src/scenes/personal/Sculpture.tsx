import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sculptBegin, sculptCommon, sculptNormal } from './sculptShaders';

/** Where the sculpture sits and how brightly it is lit. */
export type SculptState = { sculpt: [number, number, number]; sculptScale: number; intensity: number };

type Props = {
  detail: number;
  state: React.RefObject<SculptState>;
  accent: React.RefObject<THREE.Color>;
  animate: boolean;
};

/**
 * Liquid-metal sculpture: a noise-displaced chrome form with a graphite ring,
 * a muted-lime satellite and two coloured light blades for the glass to bend.
 */
export function Sculpture({ detail, state, accent, animate }: Props) {
  const root = useRef<THREE.Group>(null!);
  const blob = useRef<THREE.Mesh>(null!);
  const ring = useRef<THREE.Mesh>(null!);
  const moon = useRef<THREE.Mesh>(null!);
  const rim = useRef<THREE.PointLight>(null!);
  const bladeA = useRef<THREE.MeshBasicMaterial>(null!);

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uAmp: { value: 0.32 }, uFreq: { value: 0.95 } }), []);

  const chrome = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#c9d2de'),
      metalness: 1,
      roughness: 0.17,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.9,
    });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${sculptCommon}`)
        .replace('#include <beginnormal_vertex>', sculptNormal)
        .replace('#include <begin_vertex>', sculptBegin);
    };
    return m;
  }, [uniforms]);

  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, detail), [detail]);

  useFrame((s, dt) => {
    const k = state.current;
    if (!k) return;
    const t = animate ? s.clock.elapsedTime : 0;
    uniforms.uTime.value = t;

    const r = root.current;
    r.position.x = THREE.MathUtils.damp(r.position.x, k.sculpt[0], 3, dt);
    r.position.y = THREE.MathUtils.damp(r.position.y, k.sculpt[1], 3, dt);
    r.position.z = THREE.MathUtils.damp(r.position.z, k.sculpt[2], 3, dt);
    const sc = THREE.MathUtils.damp(r.scale.x, k.sculptScale, 3, dt);
    r.scale.setScalar(sc);

    blob.current.rotation.y = t * 0.08;
    blob.current.rotation.x = Math.sin(t * 0.13) * 0.25;
    ring.current.rotation.x = Math.PI / 2.3 + Math.sin(t * 0.2) * 0.12;
    ring.current.rotation.z = t * 0.1;
    moon.current.position.set(Math.cos(t * 0.25) * 1.75, 0.65 + Math.sin(t * 0.4) * 0.15, Math.sin(t * 0.25) * 1.1);

    if (accent.current) {
      rim.current.color.lerp(accent.current, 1 - Math.exp(-dt * 2));
      bladeA.current.color.copy(rim.current.color).multiplyScalar(1.15);
    }
    rim.current.intensity = 22 * k.intensity;
    chrome.envMapIntensity = 0.5 + 1.4 * k.intensity;
  });

  return (
    <group ref={root}>
      <mesh ref={blob} geometry={geo} material={chrome} scale={1.15} />
      <mesh ref={ring}>
        <torusGeometry args={[1.85, 0.028, 16, 160]} />
        <meshStandardMaterial color="#3a414c" metalness={1} roughness={0.32} />
      </mesh>
      <mesh ref={moon}>
        <sphereGeometry args={[0.11, 32, 32]} />
        <meshStandardMaterial color="#a3c76a" emissive="#a3c76a" emissiveIntensity={0.55} roughness={0.35} metalness={0.2} />
      </mesh>

      {/* light blades behind the form — the fins split these into spectra */}
      <mesh position={[-0.9, 0, -1.6]}>
        <planeGeometry args={[0.045, 6]} />
        <meshBasicMaterial ref={bladeA} color="#548bff" toneMapped={false} />
      </mesh>
      <mesh position={[1.3, 0.3, -1.9]}>
        <planeGeometry args={[0.04, 6]} />
        <meshBasicMaterial color={new THREE.Color('#9278dc').multiplyScalar(1.1)} toneMapped={false} />
      </mesh>
      <mesh position={[0.2, -0.2, -2.2]}>
        <planeGeometry args={[0.025, 6]} />
        <meshBasicMaterial color={new THREE.Color('#bec8d5').multiplyScalar(0.9)} toneMapped={false} />
      </mesh>

      <pointLight ref={rim} position={[-2.2, 1.5, -1.5]} distance={9} decay={1.6} color="#548bff" />
      <pointLight position={[2.5, 2.4, 2.5]} intensity={18} distance={10} decay={1.7} color="#e6ebf2" />
    </group>
  );
}
