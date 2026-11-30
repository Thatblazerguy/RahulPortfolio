import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { applyStage, type Rig } from './rig';
import type { InstallationConfig } from './config';
import { sceneStore } from '../../lib/sceneStore';

/**
 * Drives the rig each frame from the page's narrative stage: damped stage,
 * damped pointer, animation clock, camera dolly, lateral offset and layer fade.
 */
export function CameraRig({
  config,
  rig,
  motion,
  group,
  narrow,
}: {
  config: InstallationConfig;
  rig: React.RefObject<Rig>;
  motion: boolean;
  group: React.RefObject<THREE.Group>;
  narrow: boolean;
}) {
  const { camera, gl } = useThree();
  const look = useRef(new THREE.Vector3(0, -0.1, 0));
  // Scratch camera without pointer parallax: the slot is fitted to the composed
  // view, and the parallax then moves the objects with the rest of the scene.
  const fit = useRef(new THREE.PerspectiveCamera());
  const out = useRef(1);
  const v = useRef(new THREE.Vector3());

  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 20);
    const r = rig.current!;
    // Reduced motion: discrete calm compositions, no in-between travel.
    const goal = motion ? sceneStore.stage : Math.max(0.3, Math.round(sceneStore.stage));
    r.stage = motion ? THREE.MathUtils.damp(r.stage, goal, 2.8, dt) : goal;
    r.ex = motion ? THREE.MathUtils.damp(r.ex, sceneStore.exhibit, 3.2, dt) : sceneStore.exhibit;
    r.time += motion ? dt * config.animation.speed : 0;
    const allow = motion && config.camera.parallax > 0;
    r.pointer.x = THREE.MathUtils.damp(r.pointer.x, allow ? sceneStore.pointer.x : 0, 2.5, dt);
    r.pointer.y = THREE.MathUtils.damp(r.pointer.y, allow ? sceneStore.pointer.y : 0, 2.5, dt);
    applyStage(r, config);
    out.current = motion ? THREE.MathUtils.damp(out.current, sceneStore.wheelOut, 6, dt) : sceneStore.wheelOut;
    r.chapter *= out.current;

    const k = config.camera.parallax;
    camera.position.set(r.cam[0] + r.pointer.x * k, r.cam[1] + r.pointer.y * k * 0.5, r.cam[2]);
    camera.lookAt(look.current);

    // Project objects: map the DOM slot (viewport fractions) onto the z = 0 plane.
    const sl = sceneStore.slot;
    r.slot.on = sl.on;
    if (sl.on) {
      const persp = camera as THREE.PerspectiveCamera;
      const fc = fit.current;
      fc.fov = persp.fov;
      fc.aspect = persp.aspect;
      fc.near = persp.near;
      fc.far = persp.far;
      fc.position.set(r.cam[0], r.cam[1], r.cam[2]);
      fc.lookAt(look.current);
      fc.updateProjectionMatrix();
      fc.updateMatrixWorld();
      const p = v.current.set(sl.x * 2 - 1, 1 - sl.y * 2, 0.5).unproject(fc).sub(fc.position).normalize();
      const t = -fc.position.z / p.z;
      r.slot.x = fc.position.x + p.x * t;
      r.slot.y = fc.position.y + p.y * t;
      const H = 2 * Math.tan(THREE.MathUtils.degToRad(fc.fov / 2)) * t * -p.z;
      r.slot.w = sl.w * H * fc.aspect;
      r.slot.h = sl.h * H;
    }

    if (group.current) group.current.position.x = config.objects.groupX + (narrow ? 0 : r.dx);
    // Quiet sections: the installation steps back behind the content.
    const o = r.opacity.toFixed(3);
    if (gl.domElement.style.opacity !== o) gl.domElement.style.opacity = o;
  });
  return null;
}
