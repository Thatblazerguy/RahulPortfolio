import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { profile } from '../../data/profile';

/**
 * Portrait behind a strip of CSS "fins" with restrained 3D tilt and a
 * directional light that follows the pointer.
 */
export function Portrait({ tall = false }: { tall?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 120, damping: 20 });
  const sy = useSpring(py, { stiffness: 120, damping: 20 });
  const rotY = useTransform(sx, [0, 1], reduce ? [0, 0] : [-5, 5]);
  const rotX = useTransform(sy, [0, 1], reduce ? [0, 0] : [4, -4]);
  const light = useTransform([sx, sy], ([x, y]: number[]) => `radial-gradient(60% 50% at ${x * 100}% ${y * 100}%, rgb(255 255 255 / 0.14), transparent 70%)`);

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div className={`portrait${tall ? ' portrait--tall' : ''}`} ref={ref} onPointerMove={onMove} onPointerLeave={reset} style={{ perspective: 1200 }}>
      <motion.figure className="portrait-frame" style={{ rotateX: rotX, rotateY: rotY }}>
        <img src={profile.portrait.src} alt={profile.portrait.alt} loading="lazy" decoding="async" />
        <div className="portrait-fins" aria-hidden>
          {[0.6, 1, 0.4, 0.8, 0.5].map((w, i) => (
            <span key={i} style={{ flexGrow: w }} />
          ))}
        </div>
        <motion.div className="portrait-light" style={{ background: light }} aria-hidden />
        <figcaption className="portrait-cap">
          <span className="label">{profile.name}</span>
          <span className="label">{profile.location}</span>
        </figcaption>
      </motion.figure>
    </div>
  );
}
