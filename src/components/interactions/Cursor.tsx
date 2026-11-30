import { useEffect, useRef, useState } from 'react';
import { sceneStore } from '../../lib/sceneStore';
import './cursor.css';

/**
 * Dot + ring + soft spotlight. Context states come from data attributes:
 *   data-cursor="link" | "view" | "drag" | "text"   data-cursor-label="Open"
 * Disabled entirely on touch / coarse pointers. Also feeds the 3D pointer.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [state, setState] = useState<{ kind: string; label: string }>({ kind: 'default', label: '' });

  // Pointer for the scene — even on touch devices this is harmless.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      sceneStore.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      sceneStore.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(fine.matches && !reduce.matches);
    update();
    fine.addEventListener('change', update);
    reduce.addEventListener('change', update);
    return () => {
      fine.removeEventListener('change', update);
      reduce.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add('has-custom-cursor');
    let x = window.innerWidth / 2,
      y = window.innerHeight / 2,
      rx = x,
      ry = y,
      sx = x,
      sy = y,
      raf = 0,
      visible = false;

    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(tick);
      if (!visible) {
        visible = true;
        rx = sx = x;
        ry = sy = y;
        document.documentElement.classList.add('cursor-visible');
      }
      const t = (e.target as HTMLElement)?.closest?.('[data-cursor], a, button, input, textarea, select, [role="button"]') as HTMLElement | null;
      if (!t) return setState((s) => (s.kind === 'default' ? s : { kind: 'default', label: '' }));
      const kind = t.dataset.cursor ?? (t.matches('input, textarea') ? 'text' : 'link');
      const label = t.dataset.cursorLabel ?? '';
      setState((s) => (s.kind === kind && s.label === label ? s : { kind, label }));
    };
    const leave = () => {
      visible = false;
      document.documentElement.classList.remove('cursor-visible');
    };
    const down = () => document.documentElement.classList.add('cursor-down');
    const up = () => document.documentElement.classList.remove('cursor-down');

    const tick = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      sx += (x - sx) * 0.08;
      sy += (y - sy) * 0.08;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (spot.current) spot.current.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
      // rest once the trailing spotlight has caught up; the next pointermove wakes the loop
      const settled = Math.abs(x - sx) + Math.abs(y - sy) < 0.1;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.documentElement.classList.remove('has-custom-cursor', 'cursor-visible', 'cursor-down');
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div className="cursor" data-state={state.kind} aria-hidden>
      <div ref={spot} className="cursor-spot" />
      <div ref={ring} className="cursor-ring">
        <span className="cursor-label">{state.label}</span>
      </div>
      <div ref={dot} className="cursor-dot" />
    </div>
  );
}
