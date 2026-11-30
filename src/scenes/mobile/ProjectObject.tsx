import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Microphone } from '../exhibits/MeetingScribeScene';
import { CarModel } from '../personal/RaceCar';
import { BallModel, BlobShadow } from '../personal/CricketBall';
import { PALETTE } from '../personal/config';
import type { Rig } from '../personal/rig';

/**
 * One flagship object for the phone project list, in its own small inline canvas.
 * Inline (not the fixed page canvas) so it scrolls with the page on the compositor
 * instead of trailing a frame behind. Only mounted near the viewport and only
 * animating while visible (see components/mobile/ObjectSlot). Lightweight on purpose:
 * low-detail models, one env map, no post-processing, no particles.
 */
export type ObjectKind = 'mic' | 'car' | 'ball';

type Motion = {
  /** 0 when the slot enters at the bottom of the screen, 1 when it leaves at the top. */
  scroll: number;
  /** Extra yaw from a horizontal drag; eases back to 0 on release. */
  drag: number;
  dragging: boolean;
  time: number;
};

const FRAMING: Record<ObjectKind, { scale: number; y: number; yaw: number; tilt: number; shadowY: number; shadow: number }> = {
  mic: { scale: 0.92, y: 0.22, yaw: 0.5, tilt: 0.04, shadowY: -1.12, shadow: 1.3 },
  car: { scale: 0.74, y: -0.12, yaw: -0.62, tilt: 0.16, shadowY: -0.06, shadow: 3.7 },
  ball: { scale: 0.78, y: 0.12, yaw: 0, tilt: 0.3, shadowY: -1.05, shadow: 1.6 },
};

/** A cheap studio environment for reflections: a few emissive cards baked once into PMREM. */
function StudioEnv() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#C9CED6');
    const cards: [string, number, [number, number, number], [number, number]][] = [
      ['#ffffff', 1.7, [0, 6, 1], [12, 3]],
      ['#ffffff', 1.3, [-7, 1.5, 3], [3, 8]],
      ['#f2f5ff', 1.2, [7, 1, 2], [2.5, 7]],
      ['#2B3038', 1, [0, -5, 2], [14, 3]],
      ['#4C83F7', 0.7, [-4, -1, -6], [1, 6]],
    ];
    for (const [color, k, pos, [w, h]] of cards) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.scale.set(w, h, 1);
      m.lookAt(0, 0, 0);
      room.add(m);
    }
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.7;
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
  }, [gl, scene]);
  return null;
}

/** Thin bars behind the microphone that breathe like a quiet voice: the "audio in" of Meeting Scribe. */
function Waveform({ motion }: { motion: React.RefObject<Motion> }) {
  const COUNT = 26;
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const { geo, mat } = useMemo(
    () => ({
      geo: new THREE.BoxGeometry(0.05, 1, 0.05),
      mat: new THREE.MeshBasicMaterial({ color: PALETTE.blue, transparent: true, opacity: 0.55, toneMapped: false }),
    }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(() => {
    const t = motion.current.time;
    for (let i = 0; i < COUNT; i++) {
      const u = i / (COUNT - 1) - 0.5; // -0.5 … 0.5
      const envelope = Math.cos(u * Math.PI) ** 2; // taller toward the centre
      const voice = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 0.7) * Math.sin(t * 0.9 + i * 0.33);
      const h = 0.06 + envelope * (0.2 + 0.5 * voice);
      m.makeScale(1, h, 1).setPosition(u * 3.6, 0, 0);
      mesh.current.setMatrixAt(i, m);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geo, mat, COUNT]} position={[0, 0.62, -0.75]} frustumCulled={false} />;
}

function Subject({ kind, motion }: { kind: ObjectKind; motion: React.RefObject<Motion> }) {
  const f = FRAMING[kind];
  const turn = useRef<THREE.Group>(null!);
  const lift = useRef<THREE.Group>(null!);
  const spin = useRef<THREE.Group>(null);
  // CarModel only reads `time` from the rig, to roll its wheels.
  const rig = useRef({ time: 0 } as Rig);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 20);
    const mo = motion.current;
    mo.time += dt;
    rig.current.time = mo.time * 0.5;
    if (!mo.dragging) mo.drag = THREE.MathUtils.damp(mo.drag, 0, 2.2, dt);
    const scrollYaw = (mo.scroll - 0.5) * 0.7;
    const idle = Math.sin(mo.time * 0.35) * (kind === 'car' ? 0.18 : 0.12);
    const goal = f.yaw + scrollYaw + idle + mo.drag;
    turn.current.rotation.y = THREE.MathUtils.damp(turn.current.rotation.y, goal, 5, dt);
    lift.current.position.y = f.y + Math.sin(mo.time * 0.8) * (kind === 'car' ? 0.015 : 0.04);
    if (spin.current) spin.current.rotation.y = mo.time * 0.25;
  });

  return (
    <group scale={f.scale}>
      <group ref={lift} position={[0, f.y, 0]}>
        <group ref={turn} rotation={[f.tilt, f.yaw, 0]}>
          {kind === 'mic' && <Microphone lite />}
          {kind === 'car' && <CarModel detail={0.35} rig={rig} shadow={false} />}
          {kind === 'ball' && <BallModel detail={0.35} spin={spin} />}
        </group>
      </group>
      {kind === 'mic' && <Waveform motion={motion} />}
      <BlobShadow position={[0, f.shadowY, 0]} scale={[f.shadow, 1, f.shadow * 0.55]} opacity={0.16} />
    </group>
  );
}

/** Keeps a demand-mode canvas drawing while a drag settles or the slot scrolls (reduced motion). */
function DemandDriver({ motion, animate }: { motion: React.RefObject<Motion>; animate: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useFrame(() => {
    if (!animate && (motion.current.dragging || Math.abs(motion.current.drag) > 0.002)) invalidate();
  });
  return null;
}

export default function ProjectObject({
  kind,
  active,
  reducedMotion,
  onReady,
}: {
  kind: ObjectKind;
  /** On screen: run the render loop. Off screen: hold the last frame. */
  active: boolean;
  reducedMotion: boolean;
  onReady?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const motion = useRef<Motion>({ scroll: 0.5, drag: 0, dragging: false, time: 0 });
  const [invalidate, setInvalidate] = useState<(() => void) | null>(null);
  const animate = active && !reducedMotion;

  // Scroll position of the slot → a gentle turn. Listening only while on screen.
  useEffect(() => {
    if (!active) return;
    const el = host.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      motion.current.scroll = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      if (!animate) invalidate?.();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [active, animate, invalidate]);

  // Horizontal drag turns the object; vertical movement stays a page scroll (touch-action: pan-y).
  const start = useRef<{ x: number; drag: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    start.current = { x: e.clientX, drag: motion.current.drag };
    motion.current.dragging = true;
    invalidate?.();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const w = host.current?.clientWidth || 300;
    motion.current.drag = THREE.MathUtils.clamp(start.current.drag + ((e.clientX - start.current.x) / w) * Math.PI, -1.6, 1.6);
    invalidate?.();
  };
  const onUp = () => {
    start.current = null;
    motion.current.dragging = false;
    invalidate?.();
  };

  return (
    <div
      ref={host}
      className="mp-canvas"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onUp}
    >
      <Canvas
        dpr={[1, 2]}
        frameloop={animate ? 'always' : 'demand'}
        camera={{ position: [0, 0.35, 6.2], fov: 28, near: 0.1, far: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power', stencil: false }}
        onCreated={({ gl, invalidate: inv, camera }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMapping = THREE.NoToneMapping;
          camera.lookAt(0, 0, 0);
          setInvalidate(() => inv);
          onReady?.();
        }}
      >
        <StudioEnv />
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 5, 4]} intensity={1.5} />
        <directionalLight position={[-4, 2, -3]} intensity={0.5} color="#dfe7ff" />
        <Subject kind={kind} motion={motion} />
        <DemandDriver motion={motion} animate={animate} />
      </Canvas>
    </div>
  );
}
