import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { lightGlassFragment, lightGlassVertex } from './shaders';
import { useRenderTarget } from '../helpers';
import type { InstallationConfig } from './config';
import type { Rig } from './rig';

function prng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TINTS = ['#F7F8FA', '#EEF2F8', '#F2F4F7', '#E9EFFA', '#F5F6F8'];

type Props = { config: InstallationConfig['panels']; quality: InstallationConfig['quality']; rig: React.RefObject<Rig> };

/**
 * Vertical architectural glass fins. Takes over rendering:
 * capture pass without fins → final pass where every fin refracts the capture.
 */
export function GlassPanels({ config: c, quality, rig }: Props) {
  const group = useRef<THREE.Group>(null!);
  const meshes = useRef<THREE.Mesh[]>([]);
  const { gl } = useThree();
  const target = useRenderTarget(quality.fbo);
  const buf = useMemo(() => new THREE.Vector2(), []);

  const fins = useMemo(() => {
    const rnd = prng(2024 + c.count);
    const widths = Array.from({ length: c.count }, () => c.width[0] + rnd() * (c.width[1] - c.width[0]));
    const gaps = Array.from({ length: c.count - 1 }, () => c.spacing[0] + rnd() * (c.spacing[1] - c.spacing[0]));
    const total = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    let x = -total / 2;
    return widths.map((w, i) => {
      const cx = x + w / 2;
      x += w + (gaps[i] ?? 0);
      // alternate stretch / compress so neighbours never agree — the sliced look
      const stretch = i % 2 === 0 ? 1 : -1;
      const mag = stretch > 0 ? 1 + rnd() * (c.magnification[1] - 1) : c.magnification[0] + rnd() * (1 - c.magnification[0]);
      return {
        x: cx,
        w,
        z: (rnd() - 0.5) * 0.25,
        mag,
        shift: (rnd() - 0.5) * 0.05,
        strength: 0.7 + rnd() * 0.6,
        flutes: Math.round(2 + rnd() * 6),
        phase: rnd() * 10,
        frost: c.frost[0] + rnd() * (c.frost[1] - c.frost[0]),
        opacity: c.opacity[0] + rnd() * (c.opacity[1] - c.opacity[0]),
        tint: new THREE.Color(TINTS[Math.floor(rnd() * TINTS.length)]),
        blur: rnd() > 0.55 ? 0.4 + rnd() * 1.1 : 0,
        side: Math.sign(cx) || 1,
        twist: (rnd() - 0.5) * 2,
        reactive: i % c.reactiveEvery === 1,
        seed: rnd(),
      };
    });
  }, [c]);

  const geometry = useMemo(() => new THREE.BoxGeometry(1, c.height, 0.05), [c.height]);
  const materials = useMemo(
    () =>
      fins.map(
        (f) =>
          new THREE.ShaderMaterial({
            vertexShader: lightGlassVertex,
            fragmentShader: lightGlassFragment,
            transparent: true,
            depthWrite: false,
            uniforms: {
              uScene: { value: null },
              uRes: { value: new THREE.Vector2(1, 1) },
              uTime: { value: 0 },
              uRefraction: { value: c.refraction },
              uStrength: { value: f.strength },
              uMag: { value: f.mag },
              uShift: { value: f.shift },
              uFlutes: { value: f.flutes },
              uPhase: { value: f.phase },
              uChroma: { value: c.chroma },
              uBlur: { value: quality.blurTaps ? f.blur : 0 },
              uFrost: { value: f.frost },
              uOpacity: { value: f.opacity },
              uTint: { value: f.tint },
              uLight: { value: new THREE.Vector2(0.6, 0.5) },
              uEdge: { value: 1 },
            },
          }),
      ),
    [fins, c.refraction, c.chroma, quality.blurTaps],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    },
    [geometry, materials],
  );

  useFrame((s, dt) => {
    const r = rig.current;
    if (!r) return;
    // Exhibition chapters: no fins on screen, so skip the capture pass entirely.
    if (r.glass < 0.004) {
      group.current.visible = false;
      gl.render(s.scene, s.camera);
      return;
    }
    const away = (1 - r.glass) * (1 - r.glass);
    gl.getDrawingBufferSize(buf);
    for (let i = 0; i < fins.length; i++) {
      const f = fins[i];
      const m = meshes.current[i];
      if (!m) continue;
      // Scroll: fins separate from the centre and gain depth.
      const x = f.x * r.spread + f.side * (r.gap + away * 6);
      const z = c.z + f.z + (i % 2 ? 1 : -1) * r.depth * (0.4 + f.seed);
      m.position.set(x, 0, z);
      m.scale.x = f.w;
      // Some fins turn with scroll; reactive ones answer the pointer a little.
      const turn = f.twist * r.twist + (f.reactive ? r.pointer.x * 0.08 : 0);
      m.rotation.y = THREE.MathUtils.damp(m.rotation.y, turn, 4, dt);

      const u = (m.material as THREE.ShaderMaterial).uniforms;
      u.uScene.value = target.texture;
      u.uRes.value.copy(buf);
      u.uTime.value = r.time;
      u.uRefraction.value = c.refraction * r.refraction;
      u.uFrost.value = f.frost + r.frost * (1 - f.frost);
      u.uLight.value.set(0.5 + r.pointer.x * 0.4, 0.5);
    }

    group.current.visible = false;
    gl.setRenderTarget(target);
    gl.clear();
    gl.render(s.scene, s.camera);
    gl.setRenderTarget(null);
    group.current.visible = true;
    gl.render(s.scene, s.camera);
  }, 1);

  return (
    <group ref={group}>
      {fins.map((f, i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) meshes.current[i] = el;
          }}
          geometry={geometry}
          material={materials[i]}
          position={[f.x, 0, c.z]}
          renderOrder={10}
        />
      ))}
    </group>
  );
}
