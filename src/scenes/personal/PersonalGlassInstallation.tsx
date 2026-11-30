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
import { sceneStore } from '../../lib/sceneStore';
import { Sculpture, type SculptState } from './Sculpture';
import { useFrame } from '@react-three/fiber';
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
        setTier((cur) => (cur.tier === next.tier ? cur : next));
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
      <CameraRig config={config} rig={rig} motion={motion} group={group} narrow={tier.tier === 'low'} />
      <StudioLight config={config.lighting} rig={rig} />
      <StudioBackdrop rig={rig} />

      <group ref={group} position={[objects.groupX, 0, 0]}>
        {subject === 'personal' ? (
          <HeroSet rig={rig}>
            <InterfaceInstallation config={objects.ui} rig={rig} />
            <RacingLines rig={rig} />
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
