import { motion } from 'motion/react';

/**
 * Sixteen atoms that rearrange themselves into each stage of the process:
 * scattered signals → alternatives → a tree → a wireframe → a built grid → a refined layout.
 */
type A = { x: number; y: number; w: number; h: number; r: number; o: number; accent?: boolean };
const N = 16;

function scattered(): A[] {
  const pts = [
    [60, 70], [130, 40], [210, 80], [300, 50], [345, 120], [90, 150], [170, 130], [250, 160],
    [320, 210], [60, 230], [140, 220], [215, 245], [290, 260], [380, 70], [30, 140], [200, 200],
  ];
  return pts.map(([x, y], i) => ({ x, y, w: i === 15 ? 34 : 10, h: i === 15 ? 34 : 10, r: 17, o: i === 15 ? 1 : 0.55, accent: i === 15 }));
}

function explore(): A[] {
  const out: A[] = [];
  const cols = [70, 200, 330];
  for (let i = 0; i < N; i++) {
    const c = i % 3;
    const row = Math.floor(i / 3);
    const w = [70, 54, 84][c] - row * 6;
    out.push({ x: cols[c] - w / 2 + (row % 2) * 6, y: 40 + row * 44, w, h: 30, r: 6, o: c === 1 ? 1 : 0.45, accent: c === 1 && row === 0 });
  }
  return out;
}

function tree(): A[] {
  const out: A[] = [{ x: 170, y: 24, w: 60, h: 26, r: 6, o: 1, accent: true }];
  [70, 200, 330].forEach((x) => out.push({ x: x - 34, y: 104, w: 68, h: 24, r: 6, o: 0.9 }));
  [70, 200, 330].forEach((x) => [-30, 0, 30].forEach((d) => out.push({ x: x + d - 12, y: 184 + Math.abs(d) * 0.4, w: 24, h: 18, r: 4, o: 0.55 })));
  while (out.length < N) out.push({ x: 200, y: 260, w: 0, h: 0, r: 0, o: 0 });
  return out;
}

function wire(filled: boolean): A[] {
  const o = filled ? 0.95 : 0.5;
  const out: A[] = [
    { x: 30, y: 24, w: 340, h: 18, r: 4, o }, // nav
    { x: 30, y: 58, w: 200, h: 26, r: 4, o: 1, accent: filled }, // headline
    { x: 30, y: 92, w: 150, h: 8, r: 3, o },
    { x: 30, y: 106, w: 120, h: 8, r: 3, o },
    { x: 250, y: 58, w: 120, h: 92, r: 6, o }, // media
    { x: 30, y: 168, w: 104, h: 82, r: 6, o },
    { x: 148, y: 168, w: 104, h: 82, r: 6, o },
    { x: 266, y: 168, w: 104, h: 82, r: 6, o },
    { x: 30, y: 124, w: 64, h: 20, r: 10, o: 1, accent: filled },
    { x: 102, y: 124, w: 54, h: 20, r: 10, o },
  ];
  while (out.length < N) out.push({ x: 200, y: 270, w: 0, h: 0, r: 0, o: 0 });
  return out;
}

function refined(): A[] {
  const out: A[] = [
    { x: 30, y: 30, w: 30, h: 8, r: 4, o: 0.6 },
    { x: 30, y: 62, w: 230, h: 34, r: 4, o: 1 },
    { x: 30, y: 104, w: 170, h: 34, r: 4, o: 1 },
    { x: 30, y: 158, w: 200, h: 8, r: 4, o: 0.45 },
    { x: 30, y: 172, w: 160, h: 8, r: 4, o: 0.45 },
    { x: 30, y: 204, w: 92, h: 30, r: 15, o: 1, accent: true },
    { x: 130, y: 204, w: 84, h: 30, r: 15, o: 0.4 },
    { x: 290, y: 30, w: 4, h: 230, r: 2, o: 0.5 },
    { x: 304, y: 50, w: 10, h: 190, r: 3, o: 0.35 },
    { x: 324, y: 40, w: 6, h: 210, r: 3, o: 0.6 },
    { x: 340, y: 60, w: 16, h: 170, r: 4, o: 0.3 },
    { x: 366, y: 45, w: 4, h: 200, r: 2, o: 0.55 },
  ];
  while (out.length < N) out.push({ x: 200, y: 270, w: 0, h: 0, r: 0, o: 0 });
  return out;
}

const LAYOUTS: A[][] = [scattered(), explore(), tree(), wire(false), wire(true), refined()];

export function ProcessVisual({ stage }: { stage: number }) {
  const layout = LAYOUTS[stage];
  const showLinks = stage === 2;
  return (
    <svg viewBox="0 0 400 290" className="process-svg" role="presentation">
      <defs>
        <pattern id="pv-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgb(190 200 213 / 0.07)" strokeWidth="1" />
        </pattern>
        <linearGradient id="pv-acc" x1="0" x2="1">
          <stop offset="0" stopColor="#548BFF" />
          <stop offset="1" stopColor="#9278DC" />
        </linearGradient>
      </defs>
      <motion.rect width="400" height="290" fill="url(#pv-grid)" animate={{ opacity: stage >= 3 ? 1 : 0.4 }} />

      <motion.g animate={{ opacity: showLinks ? 1 : 0 }} transition={{ duration: 0.5 }} stroke="rgb(190 200 213 / 0.3)" fill="none">
        {[70, 200, 330].map((x) => (
          <path key={x} d={`M200 50 C200 78, ${x} 76, ${x} 104`} />
        ))}
        {[70, 200, 330].map((x) => [-30, 0, 30].map((d) => <path key={`${x}${d}`} d={`M${x} 128 L${x + d} ${184 + Math.abs(d) * 0.4}`} />))}
      </motion.g>

      {layout.map((a, i) => (
        <motion.rect
          key={i}
          initial={false}
          animate={{ x: a.x, y: a.y, width: a.w, height: a.h, rx: a.r, opacity: a.o }}
          transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.8, delay: i * 0.012 }}
          fill={a.accent ? 'url(#pv-acc)' : stage === 4 ? 'rgb(190 200 213 / 0.22)' : 'rgb(190 200 213 / 0.14)'}
          stroke={a.accent ? 'none' : 'rgb(190 200 213 / 0.35)'}
          strokeWidth={stage === 3 ? 1 : 0.6}
          strokeDasharray={stage === 3 ? '3 3' : '0'}
        />
      ))}

      <motion.g animate={{ opacity: stage === 4 ? 1 : 0 }} fontFamily="Geist Mono Variable, monospace" fontSize="8" fill="rgb(190 200 213 / 0.6)">
        <text x="30" y="276">{'<Nav />'}</text>
        <text x="120" y="276">{'<Hero />'}</text>
        <text x="210" y="276">{'<Grid cols={3} />'}</text>
      </motion.g>
    </svg>
  );
}
