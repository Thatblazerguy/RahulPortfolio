import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE, type InstallationConfig } from './config';
import type { Rig } from './rig';
import { EDITORIAL, FONT, MONO, onCanvasFontsReady } from '../exhibits/common';

/* ── Canvas-drawn interface sheets: precise, sparse, technical ── */
type Kind = 'layout' | 'components' | 'type' | 'redline';
const W = 1024;
const H = 680;

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function drawSheet(kind: Kind) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  // painted again once the web fonts are in (canvas text doesn't wait for them)
  const paint = () => {
    // frosted sheet
    rr(g, 4, 4, W - 8, H - 8, 34);
    g.fillStyle = 'rgba(255,255,255,0.62)';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(105,117,134,0.28)';
    g.stroke();
    // window chrome
    ['#D85C5C', '#C4CBD4', '#C4CBD4'].forEach((col, i) => {
      g.beginPath();
      g.arc(46 + i * 30, 44, 8, 0, Math.PI * 2);
      g.fillStyle = i === 0 ? 'rgba(216,92,92,0.55)' : col;
      g.fill();
    });
    g.fillStyle = 'rgba(105,117,134,0.18)';
    g.fillRect(4, 80, W - 8, 2);
    const skel = (x: number, y: number, w: number, h = 14, a = 0.16) => {
      rr(g, x, y, w, h, h / 2);
      g.fillStyle = `rgba(105,117,134,${a})`;
      g.fill();
    };

    if (kind === 'layout') {
      // 12-col grid
      g.strokeStyle = 'rgba(76,131,247,0.12)';
      g.lineWidth = 2;
      for (let i = 0; i <= 12; i++) {
        const x = 60 + i * ((W - 120) / 12);
        g.beginPath();
        g.moveTo(x, 110);
        g.lineTo(x, H - 40);
        g.stroke();
      }
      skel(70, 130, 380, 46, 0.22);
      skel(70, 196, 300);
      skel(70, 222, 240);
      rr(g, 70, 262, 150, 46, 23);
      g.fillStyle = PALETTE.blue;
      g.fill();
      rr(g, 560, 120, 390, 230, 20);
      g.strokeStyle = 'rgba(105,117,134,0.3)';
      g.setLineDash([10, 10]);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(560, 120);
      g.lineTo(950, 350);
      g.moveTo(950, 120);
      g.lineTo(560, 350);
      g.strokeStyle = 'rgba(105,117,134,0.18)';
      g.stroke();
      [0, 1, 2].forEach((i) => {
        rr(g, 70 + i * 296, 400, 270, 220, 18);
        g.strokeStyle = 'rgba(105,117,134,0.25)';
        g.stroke();
        skel(96 + i * 296, 430, 120, 12, 0.2);
        skel(96 + i * 296, 456, 200);
      });
    }

    if (kind === 'components') {
      g.font = `500 26px ${FONT}`;
      g.fillStyle = PALETTE.charcoal;
      g.fillText('Components', 60, 140);
      // buttons
      rr(g, 60, 180, 200, 60, 30);
      g.fillStyle = PALETTE.charcoal;
      g.fill();
      rr(g, 280, 180, 200, 60, 30);
      g.strokeStyle = 'rgba(26,29,35,0.6)';
      g.lineWidth = 3;
      g.stroke();
      // toggle
      rr(g, 520, 186, 96, 48, 24);
      g.fillStyle = PALETTE.blue;
      g.fill();
      g.beginPath();
      g.arc(592, 210, 18, 0, Math.PI * 2);
      g.fillStyle = '#fff';
      g.fill();
      // slider
      g.fillStyle = 'rgba(105,117,134,0.2)';
      g.fillRect(660, 207, 280, 6);
      g.fillStyle = PALETTE.blue;
      g.fillRect(660, 207, 170, 6);
      g.beginPath();
      g.arc(830, 210, 16, 0, Math.PI * 2);
      g.fillStyle = '#fff';
      g.fill();
      g.strokeStyle = 'rgba(105,117,134,0.4)';
      g.stroke();
      // input + checkbox list
      rr(g, 60, 290, 420, 64, 14);
      g.strokeStyle = 'rgba(105,117,134,0.35)';
      g.stroke();
      skel(84, 315, 160);
      [0, 1, 2].forEach((i) => {
        rr(g, 560, 290 + i * 56, 30, 30, 8);
        g.strokeStyle = 'rgba(105,117,134,0.45)';
        g.stroke();
        if (i === 0) {
          g.fillStyle = PALETTE.blue;
          g.fill();
        }
        skel(608, 298 + i * 56, 180 + i * 30);
      });
      g.font = `22px ${MONO}`;
      g.fillStyle = 'rgba(105,117,134,0.8)';
      g.fillText('radius 999 · 14 · 8', 60, 430);
      g.fillText('state  default / hover / active', 60, 470);
    }

    if (kind === 'type') {
      g.fillStyle = PALETTE.charcoal;
      // the specimen sheet shows the editorial face
      g.font = `400 300px ${EDITORIAL}`;
      g.fillText('Aa', 60, 420);
      g.font = `22px ${MONO}`;
      g.fillStyle = 'rgba(105,117,134,0.85)';
      ['H1   64 / 68   −4%', 'H2   40 / 44   −3%', 'Body 17 / 26    0%', 'Meta 12 / 17  +1%'].forEach((t, i) => g.fillText(t, 560, 170 + i * 52));
      g.strokeStyle = 'rgba(216,92,92,0.6)';
      g.lineWidth = 2;
      [140, 420].forEach((y) => {
        g.beginPath();
        g.moveTo(50, y);
        g.lineTo(520, y);
        g.stroke();
      });
      skel(560, 420, 360, 14, 0.14);
      skel(560, 448, 300, 14, 0.14);
      skel(560, 476, 330, 14, 0.14);
    }

    if (kind === 'redline') {
      g.strokeStyle = 'rgba(105,117,134,0.14)';
      g.lineWidth = 2;
      for (let x = 40; x < W; x += 32) {
        g.beginPath();
        g.moveTo(x, 90);
        g.lineTo(x, H - 20);
        g.stroke();
      }
      for (let y = 100; y < H; y += 32) {
        g.beginPath();
        g.moveTo(10, y);
        g.lineTo(W - 10, y);
        g.stroke();
      }
      rr(g, 200, 200, 520, 300, 24);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fill();
      g.strokeStyle = 'rgba(76,131,247,0.8)';
      g.lineWidth = 3;
      g.stroke();
      // spacing redlines
      g.strokeStyle = PALETTE.red;
      g.fillStyle = PALETTE.red;
      g.lineWidth = 2;
      const dim = (x1: number, y1: number, x2: number, y2: number, label: string) => {
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
        g.font = `20px ${MONO}`;
        g.fillText(label, (x1 + x2) / 2 + 8, (y1 + y2) / 2 - 6);
      };
      dim(200, 170, 720, 170, '520');
      dim(170, 200, 170, 500, '300');
      dim(232, 232, 232, 264, '32');
      skel(264, 232, 260, 22, 0.24);
      skel(264, 272, 380);
      skel(264, 298, 340);
      // selection handles
      [
        [200, 200],
        [720, 200],
        [200, 500],
        [720, 500],
      ].forEach(([x, y]) => {
        g.fillStyle = '#fff';
        g.fillRect(x - 8, y - 8, 16, 16);
        g.strokeStyle = PALETTE.blue;
        g.strokeRect(x - 8, y - 8, 16, 16);
      });
    }
  };
  paint();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  onCanvasFontsReady(() => {
    g.clearRect(0, 0, W, H);
    paint();
    t.needsUpdate = true;
  });
  return t;
}

/* ── 3D cursor ── */
function cursorGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0, -1);
  s.lineTo(0.27, -0.75);
  s.lineTo(0.45, -1.15);
  s.lineTo(0.6, -1.08);
  s.lineTo(0.42, -0.69);
  s.lineTo(0.78, -0.66);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
}

const LAYOUT: { kind: Kind; pos: [number, number, number]; rot: [number, number, number]; scale: number; depth: number }[] = [
  { kind: 'layout', pos: [0.1, 0.35, 0], rot: [0, -0.16, 0], scale: 2.6, depth: 1 },
  { kind: 'type', pos: [1.55, 1.35, -0.9], rot: [0, -0.3, 0.02], scale: 1.6, depth: 0.6 },
  { kind: 'redline', pos: [-1.7, -0.2, -1.3], rot: [0, 0.22, -0.02], scale: 1.8, depth: 0.4 },
  { kind: 'components', pos: [1.45, -0.55, 0.6], rot: [0, -0.25, 0], scale: 1.4, depth: 1.3 },
];

type Props = { config: InstallationConfig['objects']['ui']; rig: React.RefObject<Rig> };

export function InterfaceInstallation({ config, rig }: Props) {
  const root = useRef<THREE.Group>(null!);
  const sheets = useRef<THREE.Group[]>([]);
  const cursor = useRef<THREE.Group>(null!);
  const items = useMemo(() => LAYOUT.slice(0, config.count), [config.count]);

  const textures = useMemo(() => items.map((i) => drawSheet(i.kind)), [items]);
  const materials = useMemo(
    () => textures.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })),
    [textures],
  );
  const plane = useMemo(() => new THREE.PlaneGeometry(1, H / W), []);
  const cursorGeo = useMemo(cursorGeometry, []);
  const cursorMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: PALETTE.charcoal, roughness: 0.25, clearcoat: 1 }), []);
  const cursorEdge = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2 }), []);

  useEffect(
    () => () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      plane.dispose();
      cursorGeo.dispose();
      cursorMat.dispose();
      cursorEdge.dispose();
    },
    [textures, materials, plane, cursorGeo, cursorMat, cursorEdge],
  );

  useFrame(() => {
    const r = rig.current;
    if (!r) return;
    const p = r.progress;
    // Each sheet lives at its own depth: scroll + pointer move them at different rates.
    items.forEach((it, i) => {
      const s = sheets.current[i];
      if (!s) return;
      s.position.set(
        it.pos[0] + r.pointer.x * 0.08 * it.depth,
        it.pos[1] + p * 0.35 * it.depth + Math.sin(r.time * 0.4 + i) * 0.03 + r.pointer.y * 0.05 * it.depth,
        it.pos[2] + p * 0.6 * it.depth,
      );
    });
    cursor.current.position.set(1.05 + Math.sin(r.time * 0.5) * 0.06, -0.05 + p * 0.3, 0.9 + p * 0.5);
    cursor.current.rotation.set(0.15, -0.35 + r.pointer.x * 0.1, 0.12);
  });

  return (
    <group ref={root} position={config.position}>
      {items.map((it, i) => (
        <group
          key={it.kind}
          ref={(el) => {
            if (el) sheets.current[i] = el;
          }}
          position={it.pos}
          rotation={it.rot}
          scale={it.scale}
        >
          <mesh geometry={plane} material={materials[i]} />
        </group>
      ))}
      <group ref={cursor} scale={0.42}>
        <mesh geometry={cursorGeo} material={cursorEdge} scale={1.12} position={[-0.04, 0.05, -0.02]} />
        <mesh geometry={cursorGeo} material={cursorMat} />
      </group>
    </group>
  );
}

/**
 * Racing-line curves weaving through the installation — the thread that
 * ties the car, the ball and the interface into one piece.
 */
export function RacingLines({ rig }: { rig: React.RefObject<Rig> }) {
  const root = useRef<THREE.Group>(null!);
  const geos = useMemo(() => {
    const a = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.2, -1.55, 0.6),
      new THREE.Vector3(-1.2, -1.45, 1.0),
      new THREE.Vector3(1.2, -1.6, 0.4),
      new THREE.Vector3(2.6, -0.6, -0.6),
      new THREE.Vector3(1.6, 0.6, -1.4),
      new THREE.Vector3(-0.4, 1.2, -1.0),
      new THREE.Vector3(-1.9, 0.6, -0.2),
      new THREE.Vector3(-2.2, -0.4, 0.2),
    ]);
    const b = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.0, -1.7, 0.2),
      new THREE.Vector3(0.0, -1.78, 0.8),
      new THREE.Vector3(2.8, -1.2, -0.2),
      new THREE.Vector3(3.4, 0.4, -1.8),
    ]);
    return [new THREE.TubeGeometry(a, 260, 0.012, 8, false), new THREE.TubeGeometry(b, 160, 0.007, 6, false)];
  }, []);
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#7FA6FA', metalness: 0.9, roughness: 0.15, emissive: PALETTE.blue, emissiveIntensity: 0.25 }),
      new THREE.MeshStandardMaterial({ color: '#D7DCE3', metalness: 1, roughness: 0.12 }),
    ],
    [],
  );
  useEffect(
    () => () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
    [geos, mats],
  );
  useFrame(() => {
    const r = rig.current;
    if (r) root.current.rotation.y = r.progress * 0.12;
  });
  return (
    <group ref={root}>
      <mesh geometry={geos[0]} material={mats[0]} />
      <mesh geometry={geos[1]} material={mats[1]} />
    </group>
  );
}
