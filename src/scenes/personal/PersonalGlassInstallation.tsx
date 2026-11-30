import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeConfig, tierConfig, type InstallationConfig } from './config';
import { makeRig, type Rig } from './rig';
import { GlassPanels } from './GlassPanels';
import { CricketBall } from './CricketBall';
import { RaceCar } from './RaceCar';
import { InterfaceInstallation, RacingLines } from './InterfaceInstallation';
import { StudioBackdrop, StudioLight } from './Lighting';
import { CameraRig } from './CameraRig';
import { AdaptiveDpr } from '../helpers';
import { onStage, sceneStore } from '../../lib/sceneStore';
import { Sculpture, type SculptState } from './Sculpture';
import { useFrame, useThree } from '@react-three/fiber';
import { Gate } from '../exhibits/common';
import { MeetingScribeScene } from '../exhibits/MeetingScribeScene';
import { MorphLine } from '../exhibits/MorphLine';
import { F1Scene } from '../exhibits/F1Scene';
import { CricketScene } from '../exhibits/CricketScene';
import { TripWiseScene } from '../exhibits/TripWiseScene';
import { VentureScene } from '../exhibits/VentureScene';

/** Hero objects step back (shrink and sink) while the exhibition runs, and return for the finale. */
function HeroSet({ rig, children }: { rig: React.RefObject<Rig>; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(() => {
    const h = rig.current?.hero ?? 1;
    const e = h * h * (3 - 2 * h);
    g.current.visible = e > 0.004;
    g.current.scale.setScalar(Math.max(0.0001, 0.35 + 0.65 * e));
    g.current.position.set(0, (1 - e) * -1.2, (1 - e) * -2);
  });
  return <group ref={g}>{children}</group>;
}

/** Last stage of the stretch where rig KEYS 2…8 are identical: camera, opacity and fins all hold still. */
const IDLE_TO = 8;
/** Phones stop the scene here (hero gone, glass gone): see CameraRig `stageCap`. */
const PHONE_STAGE_CAP = 2;

/**
 * Between the hero and the Toolkit the installation is just the studio backdrop:
 * the hero set and glass have stepped aside and (on phones) there are no exhibits.
 * Once the rig has settled there, stop the render loop ('demand' still redraws on
 * resize) and restart it as soon as the page stage leaves that stretch. Most of a
 * phone visit is spent here, so the GPU stops redrawing an unchanging frame under
 * the scrolling content.
 */
function IdleWhenEmpty({ rig, from, to = IDLE_TO, parallax, active }: { rig: React.RefObject<Rig>; from: number; to?: number; parallax: boolean; active: boolean }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const calm = useRef(0);
  const asleep = useRef(false);

  useEffect(() => {
    if (!active) return;
    const inside = () => sceneStore.stage >= from && sceneStore.stage <= to;
    const wake = () => {
      if (!asleep.current) return;
      asleep.current = false;
      calm.current = 0;
      setFrameloop('always');
    };
    // R3F only re-applies the `frameloop` prop when it changes, so start each run awake.
    wake();
    const offStage = onStage(() => {
      if (!inside()) wake();
    });
    // Desktop: the backdrop light follows the pointer.
    const onPointer = () => parallax && wake();
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      offStage();
      window.removeEventListener('pointermove', onPointer);
    };
  }, [active, from, to, parallax, setFrameloop]);

  useFrame(() => {
    const r = rig.current;
    if (!active || asleep.current || !r) return;
    const goal = sceneStore.stage;
    const px = parallax ? sceneStore.pointer.x : 0;
    const py = parallax ? sceneStore.pointer.y : 0;
    // The rig needn't have caught up with the page: every stage in [from, IDLE_TO]
    // draws the same frame, so being inside the stretch is enough. The small margin
    // matters on phones, where the rig eases toward the stage cap (2 = from) and
    // never lands on it exactly.
    const inside = (s: number) => s >= from - 0.005 && s <= to;
    const settled =
      inside(goal) &&
      inside(r.stage) &&
      r.hero < 0.004 &&
      r.glass < 0.004 &&
      Math.abs(r.pointer.x - px) < 0.002 &&
      Math.abs(r.pointer.y - py) < 0.002;
    calm.current = settled ? calm.current + 1 : 0;
    if (calm.current > 10) {
      asleep.current = true;
      setFrameloop('demand');
    }
  });
  return null;
}

export type PersonalGlassInstallationProps = {
  /** Partial overrides of any tunable (panel count, refraction, positions…) */
  config?: Partial<InstallationConfig>;
  /** Pause rendering entirely (e.g. when scrolled out of view). */
  active?: boolean;
  /**
   * 'personal' — cricket ball, F1 car and interface sheets (landing page).
   * 'sculpture' — a liquid-chrome form tinted by `accent` (case-study heroes).
   */
  subject?: 'personal' | 'sculpture';
  accent?: string;
  className?: string;
  onReady?: () => void;
};

/**
 * Light-mode refractive installation: cricket, Formula 1 and interface design
 * assembled into one sculpture behind vertical architectural glass.
 * Only the visual lives in WebGL — all text and controls stay in HTML.
 */
export default function PersonalGlassInstallation({ config: override, active = true, subject = 'personal', accent = '#4C83F7', className, onReady }: PersonalGlassInstallationProps) {
  const [tier, setTier] = useState(() => tierConfig());
  const config = useMemo(() => mergeConfig(tier, override ?? {}), [tier, override]);
  const [dpr, setDpr] = useState(config.quality.dpr);
  const rig = useRef<Rig>(makeRig());
  const group = useRef<THREE.Group>(null!);
  const motion = !sceneStore.reducedMotion;
  const sculptState = useRef<SculptState>({ sculpt: [0.55, 0.2, -0.9], sculptScale: 0.82, intensity: 0.75 });
  const accentRef = useRef(new THREE.Color(accent));
  useEffect(() => {
    accentRef.current.set(accent);
  }, [accent]);

  useEffect(() => {
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        const next = tierConfig();
        setTier((cur) => (cur.tier === next.tier && cur.phone === next.phone ? cur : next));
      }, 200);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { objects } = config;

  return (
    <Canvas
      className={className}
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: config.camera.from, fov: config.camera.fov, near: 0.1, far: 60 }}
      gl={{ antialias: tier.tier !== 'low', alpha: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.setClearColor('#F4F5F7');
        gl.toneMapping = THREE.NoToneMapping; // exact studio whites
        onReady?.();
      }}
      aria-hidden
    >
      <AdaptiveDpr onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} />
      {subject === 'personal' && (
        <IdleWhenEmpty
          rig={rig}
          active={active}
          // Exhibits beside the project wheel live until stage 5.8 (the Gate below).
          from={objects.wheelExhibit.scale > 0 ? 5.85 : 2}
          to={tier.phone ? Infinity : IDLE_TO}
          parallax={motion && config.camera.parallax > 0}
        />
      )}
      <CameraRig config={config} rig={rig} motion={motion} group={group} narrow={tier.tier === 'low'} stageCap={tier.phone ? PHONE_STAGE_CAP : Infinity} />
      <StudioLight config={config.lighting} rig={rig} />
      <StudioBackdrop rig={rig} />

      <group ref={group} position={[objects.groupX, 0, 0]}>
        {subject === 'personal' ? (
          <HeroSet rig={rig}>
            <InterfaceInstallation config={objects.ui} rig={rig} />
            {!tier.phone && <RacingLines rig={rig} />}
            <CricketBall config={objects.ball} detail={config.quality.ballDetail} rig={rig} />
            <RaceCar config={objects.car} detail={config.quality.carDetail} rig={rig} />
          </HeroSet>
        ) : (
          <Sculpture detail={tier.tier === 'low' ? 24 : 72} state={sculptState} accent={accentRef} animate={motion} />
        )}
        <GlassPanels config={config.panels} quality={config.quality} rig={rig} />
      </group>

      {subject === 'personal' && (
        <>
          {/* Project objects beside the wheel. Each is mounted only
              near its chapter, so far-away geometry is never in memory. */}
          {objects.wheelExhibit.scale > 0 && (
            <Gate rig={rig} min={0.8} max={5.8}>
              <MeetingScribeScene rig={rig} anchor={objects.wheelExhibit.position} scale={objects.wheelExhibit.scale} />
              <MorphLine rig={rig} anchor={objects.wheelExhibit.position} scale={objects.wheelExhibit.scale} />
              <F1Scene rig={rig} anchor={objects.wheelExhibit.position} scale={objects.wheelExhibit.scale} detail={config.quality.carDetail} />
              <CricketScene rig={rig} anchor={objects.wheelExhibit.position} scale={objects.wheelExhibit.scale} detail={config.quality.ballDetail} />
              <TripWiseScene rig={rig} anchor={objects.wheelExhibit.position} scale={objects.wheelExhibit.scale} />
              <VentureScene rig={rig} anchor={objects.wheelExhibit.position} scale={objects.wheelExhibit.scale} />
            </Gate>
          )}
          {/* The journey globe is now the DOM GeoGlobe in components/journey (JourneyScene is kept, unmounted). */}
        </>
      )}
    </Canvas>
  );
}
