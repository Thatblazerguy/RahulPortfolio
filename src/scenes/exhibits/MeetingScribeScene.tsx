import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from '../personal/config';
import { fitSlot, smooth, weights } from '../personal/rig';
import { BlobShadow } from '../personal/CricketBall';
import { EDITORIAL, FONT, MONO, applyPresence, canvasTexture, makeGlass, roundRect, useDispose, type RigRef } from './common';

/* ── Transcript / documentation sheets, drawn once on canvas ── */
type Sheet = { kind: 'speakerA' | 'speakerB' | 'decision' | 'action' | 'minutes'; w: number; h: number };

const SHEETS: Sheet[] = [
  { kind: 'speakerA', w: 0.92, h: 0.38 },
  { kind: 'speakerB', w: 0.9, h: 0.38 },
  { kind: 'decision', w: 0.88, h: 0.46 },
  { kind: 'action', w: 0.9, h: 0.5 },
  { kind: 'minutes', w: 0.9, h: 0.95 },
];

/** Where each sheet ends up once the minutes are assembled (local exhibit units). */
const ASSEMBLED: { p: [number, number, number]; r: [number, number, number] }[] = [
  { p: [-1.22, 0.98, 0.15], r: [0, 0.36, 0] },
  { p: [-1.28, 0.42, 0.3], r: [0, 0.32, 0] },
  { p: [1.08, 0.9, 0.2], r: [0, -0.36, 0] },
  { p: [1.1, 0.26, 0.35], r: [0, -0.34, 0] },
  { p: [-1.12, -0.6, 0.1], r: [0, 0.3, 0] },
];

/** Fragments: small, scattered, tilted — the raw conversation before structure. */
const FRAGMENT: { p: [number, number, number]; r: [number, number, number] }[] = [
  { p: [-0.55, 0.55, 0.5], r: [0.4, 0.9, 0.3] },
  { p: [0.6, 0.15, 0.55], r: [-0.3, -0.8, -0.2] },
  { p: [0.45, 0.7, 0.3], r: [0.5, -0.6, 0.4] },
  { p: [-0.4, -0.05, 0.6], r: [-0.4, 0.7, -0.3] },
  { p: [0.0, 0.45, -0.3], r: [0.2, 0.3, 0.2] },
];

const SPEAKER_COLORS = [PALETTE.blue, '#9AA3AF', PALETTE.red];

function drawSheet(kind: Sheet['kind'], w: number, h: number) {
  const W = 640;
  const H = Math.round((W * h) / w);
  return canvasTexture(W, H, (g) => {
    roundRect(g, 3, 3, W - 6, H - 6, 26);
    g.fillStyle = 'rgba(255,255,255,0.72)';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(84,139,255,0.28)';
    g.stroke();
    const line = (x: number, y: number, len: number, a = 0.17) => {
      roundRect(g, x, y, len, 12, 6);
      g.fillStyle = `rgba(104,113,125,${a})`;
      g.fill();
    };
    const tag = (text: string, color: string, y = 34) => {
      g.font = `600 22px ${MONO}`;
      const tw = g.measureText(text).width;
      roundRect(g, 30, y, tw + 34, 38, 19);
      g.fillStyle = color + '22';
      g.fill();
      g.fillStyle = color;
      g.fillText(text, 47, y + 26);
    };
    if (kind === 'speakerA' || kind === 'speakerB') {
      const a = kind === 'speakerA';
      g.beginPath();
      g.arc(52, 56, 18, 0, Math.PI * 2);
      g.fillStyle = a ? PALETTE.blue : '#9AA3AF';
      g.fill();
      g.font = `600 26px ${FONT}`;
      g.fillStyle = '#111318';
      g.fillText(a ? 'Speaker A' : 'Speaker B', 84, 65);
      g.font = `500 20px ${MONO}`;
      g.fillStyle = '#68717D';
      g.fillText(a ? '00:04:12' : '00:04:31', W - 140, 65);
      line(36, 110, W * 0.78);
      line(36, 140, W * 0.6);
      line(36, 170, W * 0.7, 0.12);
    } else if (kind === 'decision') {
      tag('DECISION', PALETTE.blue);
      line(36, 104, W * 0.8, 0.22);
      line(36, 134, W * 0.66);
      g.font = `500 20px ${MONO}`;
      g.fillStyle = '#68717D';
      g.fillText('↳ linked to transcript', 36, H - 40);
    } else if (kind === 'action') {
      tag('ACTION ITEM', PALETTE.red);
      line(36, 104, W * 0.72, 0.22);
      g.font = `500 20px ${MONO}`;
      g.fillStyle = '#68717D';
      g.fillText('OWNER', 36, 168);
      g.fillText('DEADLINE', W / 2, 168);
      line(36, 184, W * 0.3);
      line(W / 2, 184, W * 0.26);
    } else {
      g.font = `400 46px ${EDITORIAL}`;
      g.fillStyle = '#111318';
      g.fillText('Minutes of Meeting', 36, 82);
      g.fillStyle = 'rgba(17,19,24,0.12)';
      g.fillRect(36, 108, W - 72, 2);
      const sections = ['SUMMARY', 'DECISIONS', 'ACTION ITEMS', 'DISCUSSION'];
      sections.forEach((s, i) => {
        const y = 150 + i * Math.floor((H - 190) / 4);
        g.font = `600 19px ${MONO}`;
        g.fillStyle = i === 2 ? PALETTE.red : PALETTE.blue;
        g.fillText(s, 36, y);
        line(36, y + 18, W * (0.74 - i * 0.06));
        line(36, y + 44, W * (0.56 + i * 0.04), 0.11);
      });
    }
  });
}

/** Studio condenser microphone: grille cage, blue band, ceramic body, chrome shock mount.
    `lite` (phone project list): half the grille wires and coarser curves. */
export function Microphone({ lite = false }: { lite?: boolean }) {
  const parts = useMemo(() => {
    const mats = {
      grilleCore: new THREE.MeshStandardMaterial({ color: '#8E97A3', metalness: 0.85, roughness: 0.5 }),
      wire: new THREE.MeshStandardMaterial({ color: '#E8ECF1', metalness: 1, roughness: 0.14 }),
      body: new THREE.MeshPhysicalMaterial({ color: '#EEF0F3', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#E6EAF0', metalness: 1, roughness: 0.06 }),
      blue: new THREE.MeshPhysicalMaterial({ color: PALETTE.blue, roughness: 0.25, clearcoat: 1, emissive: PALETTE.blue, emissiveIntensity: 0.15 }),
    };
    const R = 0.34;
    const L = 0.46;
    // Grille: horizontal rings following the capsule profile + vertical meridians.
    const rings: THREE.BufferGeometry[] = [];
    const ringY: { y: number; r: number }[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const y = -L / 2 - R + t * (L + 2 * R);
      const dy = Math.max(0, Math.abs(y) - L / 2);
      const r = Math.sqrt(Math.max(0.0001, R * R - dy * dy)) * 1.02;
      if (r > 0.05 && (!lite || i % 2 === 0)) ringY.push({ y, r });
    }
    const ring = new THREE.TorusGeometry(1, 0.0075, 6, 48).rotateX(Math.PI / 2);
    rings.push(ring);
    // Meridian profile: lower hemisphere → straight side → upper hemisphere.
    const profile: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = -Math.PI / 2 + (i / 20) * (Math.PI / 2);
      profile.push(new THREE.Vector3(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03 - L / 2, 0));
    }
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * (Math.PI / 2);
      profile.push(new THREE.Vector3(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03 + L / 2, 0));
    }
    const meridianCurve = new THREE.CatmullRomCurve3(profile);
    const meridian = new THREE.TubeGeometry(meridianCurve, 48, 0.0055, 5, false);
    const geos = {
      core: new THREE.CapsuleGeometry(R * 0.97, L, 12, 32),
      ring,
      meridian,
      band: new THREE.CylinderGeometry(R * 1.06, R * 1.06, 0.07, 48),
      bandRing: new THREE.TorusGeometry(R * 1.07, 0.012, 8, 64).rotateX(Math.PI / 2),
      body: new THREE.CylinderGeometry(R * 0.82, R * 0.62, 0.95, 48),
      foot: new THREE.CylinderGeometry(R * 0.66, R * 0.6, 0.08, 48),
      mount: new THREE.TorusGeometry(0.62, 0.022, 10, 80),
      clip: new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8).rotateZ(Math.PI / 2),
      stem: new THREE.CylinderGeometry(0.035, 0.035, 0.7, 12),
    };
    return { mats, geos, ringY, R, L };
  }, [lite]);
  useDispose(useMemo(() => [...Object.values(parts.mats), ...Object.values(parts.geos)], [parts]));
  const { mats, geos, ringY, R, L } = parts;
  const meridians = lite ? 12 : 24;
  const headY = 0.62;
  return (
    <group>
      <group position={[0, headY, 0]}>
        <mesh geometry={geos.core} material={mats.grilleCore} />
        {ringY.map(({ y, r }, i) => (
          <mesh key={i} geometry={geos.ring} material={mats.wire} position={[0, y, 0]} scale={[r, 1, r]} />
        ))}
        {Array.from({ length: meridians }, (_, i) => (
          <mesh key={i} geometry={geos.meridian} material={mats.wire} rotation={[0, (i / meridians) * Math.PI * 2, 0]} />
        ))}
        <mesh geometry={geos.band} material={mats.blue} position={[0, -L / 2 - R * 0.5, 0]} />
      </group>
      <mesh geometry={geos.bandRing} material={mats.chrome} position={[0, headY - L / 2 - R * 0.5 + 0.05, 0]} />
      <mesh geometry={geos.body} material={mats.body} position={[0, headY - L / 2 - R * 0.5 - 0.51, 0]} />
      <mesh geometry={geos.foot} material={mats.chrome} position={[0, headY - L / 2 - R * 0.5 - 1.0, 0]} />
      {/* shock mount */}
      <group position={[0, headY - L / 2 - R * 0.5 - 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={geos.mount} material={mats.chrome} />
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return <mesh key={i} geometry={geos.clip} material={mats.wire} position={[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0]} rotation={[0, 0, a]} />;
        })}
      </group>
      <mesh geometry={geos.stem} material={mats.chrome} position={[0, headY - L / 2 - R * 0.5 - 1.38, 0]} />
    </group>
  );
}

/** Expanding sound rings in the camera plane, centred on the capsule. */
function SoundRings({ rig }: { rig: RigRef }) {
  const COUNT = 4;
  const { geo, mats } = useMemo(
    () => ({
      geo: new THREE.TorusGeometry(1, 0.006, 6, 128),
      mats: Array.from({ length: COUNT }, (_, i) => new THREE.MeshBasicMaterial({ color: i % 2 ? '#9FB9F5' : PALETTE.blue, transparent: true, opacity: 0, depthWrite: false })),
    }),
    [],
  );
  useDispose(useMemo(() => [geo, ...mats], [geo, mats]));
  const meshes = useRef<THREE.Mesh[]>([]);
  useFrame(() => {
    const r = rig.current;
    if (!r) return;
    const docs = weights.scribeDocs(r.ex);
    for (let i = 0; i < COUNT; i++) {
      const m = meshes.current[i];
      if (!m) continue;
      const t = (r.time * 0.32 + i / COUNT) % 1;
      const s = 0.45 + t * (1.4 + docs * 0.6);
      m.scale.set(s, s, s);
      mats[i].opacity = (1 - t) * (1 - t) * 0.55;
    }
  });
  return (
    <group position={[0, 0.62, 0]}>
      {mats.map((m, i) => (
        <mesh
          key={i}
          geometry={geo}
          material={m}
          ref={(el) => {
            if (el) meshes.current[i] = el;
          }}
        />
      ))}
    </group>
  );
}

export function MeetingScribeScene({ rig, anchor, scale }: { rig: RigRef; anchor: [number, number, number]; scale: number }) {
  const root = useRef<THREE.Group>(null!);
  const mic = useRef<THREE.Group>(null!);
  const sheetRefs = useRef<THREE.Group[]>([]);
  const speakerRefs = useRef<THREE.Mesh[]>([]);

  const { textures, sheetMats, glass, plane, dot, dotMats } = useMemo(() => {
    const textures = SHEETS.map((s) => drawSheet(s.kind, s.w, s.h));
    const sheetMats = textures.map(
      (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    );
    return {
      textures,
      sheetMats,
      glass: makeGlass('#F7FAFF', 0.22),
      plane: new THREE.PlaneGeometry(1, 1),
      dot: new THREE.SphereGeometry(0.055, 24, 16),
      dotMats: SPEAKER_COLORS.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, emissive: c, emissiveIntensity: 0.2 })),
    };
  }, []);
  useDispose(useMemo(() => [...textures, ...sheetMats, glass, plane, dot, ...dotMats], [textures, sheetMats, glass, plane, dot, dotMats]));

  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const r = rig.current;
    if (!r) return;
    const s = r.ex; // wheel-driven exhibit position (see rig.ts)
    const w = weights.scribe(s);
    const fit = r.slot.on ? fitSlot(r, 'scribe') : null;
    const sc = fit ? fit.s : scale;
    const ax = fit ? fit.x : anchor[0];
    const ay = fit ? fit.y : anchor[1];
    const az = r.slot.on ? 0 : anchor[2];
    applyPresence(root.current, w * r.chapter, sc);
    if (!root.current.visible) return;
    root.current.position.set(ax + r.pointer.x * 0.05 * sc, ay + ((1 - w) * -0.4 + Math.sin(r.time * 0.6) * 0.03) * sc, az);
    // Subtle turn: the microphone rotates with scroll and breathes with time.
    mic.current.rotation.y = Math.sin(r.time * 0.35) * 0.22 + (s - 2) * 0.35 + r.pointer.x * 0.12;
    mic.current.rotation.z = Math.sin(r.time * 0.5) * 0.02;

    const docs = weights.scribeDocs(s);
    for (let i = 0; i < SHEETS.length; i++) {
      const g = sheetRefs.current[i];
      if (!g) continue;
      // Staggered assembly: each sheet locks in slightly after the previous one.
      const k = smooth((docs - i * 0.1) / 0.6);
      const f = FRAGMENT[i];
      const a = ASSEMBLED[i];
      tmpA.set(...f.p);
      tmpB.set(...a.p);
      g.position.lerpVectors(tmpA, tmpB, k);
      g.position.y += Math.sin(r.time * 0.7 + i) * 0.02;
      g.rotation.set(f.r[0] + (a.r[0] - f.r[0]) * k, f.r[1] + (a.r[1] - f.r[1]) * k, f.r[2] + (a.r[2] - f.r[2]) * k);
      const sc = 0.32 + 0.68 * smooth((docs + 0.35 - i * 0.06) / 0.7);
      g.scale.set(SHEETS[i].w * sc, SHEETS[i].h * sc, 1);
    }
    // Speaker indicators: clustered on the capsule, then separate to their own lanes.
    for (let i = 0; i < 3; i++) {
      const m = speakerRefs.current[i];
      if (!m) continue;
      const sep = smooth((docs + 0.25) / 0.8);
      const orbit = r.time * 0.6 + (i / 3) * Math.PI * 2;
      const cx = Math.cos(orbit) * 0.5;
      const cz = Math.sin(orbit) * 0.5;
      const lane: [number, number, number] = [0.35 + i * 0.32, -0.85, 0.7];
      m.position.set(cx + (lane[0] - cx) * sep, 0.62 + (lane[1] - 0.62) * sep, cz + (lane[2] - cz) * sep);
    }
  });

  return (
    <group ref={root} visible={false}>
      <group ref={mic}>
        <Microphone />
      </group>
      <SoundRings rig={rig} />
      {SHEETS.map((s, i) => (
        <group
          key={s.kind}
          ref={(el) => {
            if (el) sheetRefs.current[i] = el;
          }}
        >
          <mesh geometry={plane} material={glass} scale={[1.04, 1.06, 1]} position={[0, 0, -0.012]} />
          <mesh geometry={plane} material={sheetMats[i]} />
        </group>
      ))}
      {dotMats.map((m, i) => (
        <mesh
          key={i}
          geometry={dot}
          material={m}
          ref={(el) => {
            if (el) speakerRefs.current[i] = el;
          }}
        />
      ))}
      <BlobShadow position={[0, -1.53, 0]} scale={[2.2, 1, 2.2]} opacity={0.12} />
    </group>
  );
}
