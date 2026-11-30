import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/** Half-float render target that follows the canvas size. Disposed on unmount. */
export function useRenderTarget(scale: number) {
  const { size, viewport } = useThree();
  const target = useMemo(
    () =>
      new THREE.WebGLRenderTarget(2, 2, {
        type: THREE.HalfFloatType,
        depthBuffer: true,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      }),
    [],
  );
  useEffect(() => {
    target.setSize(Math.max(2, Math.floor(size.width * viewport.dpr * scale)), Math.max(2, Math.floor(size.height * viewport.dpr * scale)));
  }, [size.width, size.height, viewport.dpr, scale, target]);
  useEffect(() => () => target.dispose(), [target]);
  return target;
}

/** Drops pixel ratio when the frame rate stays low — adaptive quality. */
export function AdaptiveDpr({ onDecline }: { onDecline: () => void }) {
  const acc = useRef({ t: 0, frames: 0, strikes: 0, done: false, warm: 0 });
  useFrame((_, dt) => {
    const a = acc.current;
    if (a.done) return;
    // A long gap means the loop was asleep (idle canvas, hidden tab), not a slow frame.
    if (dt > 0.25) {
      a.t = 0;
      a.frames = 0;
      return;
    }
    if (a.warm < 3) {
      a.warm += dt; // ignore start-up frames (shader compile, image decode)
      return;
    }
    a.t += dt;
    a.frames++;
    if (a.t >= 1.5) {
      const fps = a.frames / a.t;
      a.t = 0;
      a.frames = 0;
      if (fps < 42) {
        a.strikes++;
        onDecline();
        if (a.strikes >= 3) a.done = true;
      }
    }
  });
  return null;
}
