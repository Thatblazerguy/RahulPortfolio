import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { hasWebGL } from '../../lib/quality';
import type { ObjectKind } from '../../scenes/mobile/ProjectObject';

const ProjectObject = lazy(() => import('../../scenes/mobile/ProjectObject'));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

let webgl: boolean | null = null;

/**
 * Where a flagship's 3D object sits in the phone project list.
 * - A still render of the object (the poster) shows at once, and is the whole
 *   fallback without WebGL.
 * - The live canvas mounts only within ~half a screen of the viewport and unmounts
 *   beyond it, so at most one or two small contexts exist at a time.
 * - It animates only while actually on screen.
 */
export function ObjectSlot({ kind, label }: { kind: ObjectKind; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    webgl ??= hasWebGL();
    if (!webgl || typeof IntersectionObserver === 'undefined') return;
    const nearIO = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '60% 0px 60% 0px' });
    const seenIO = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    nearIO.observe(el);
    seenIO.observe(el);
    return () => {
      nearIO.disconnect();
      seenIO.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near) setReady(false);
  }, [near]);

  return (
    <div ref={ref} className="mp-object" data-ready={ready} role="img" aria-label={label}>
      <img className="mp-poster" src={`/images/mobile/object-${kind}.webp`} alt="" decoding="async" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} />
      {near && (
        <Boundary>
          <Suspense fallback={null}>
            <ProjectObject kind={kind} active={visible} reducedMotion={reduce} onReady={() => requestAnimationFrame(() => setReady(true))} />
          </Suspense>
        </Boundary>
      )}
      <span className="mp-object-hint" aria-hidden>
        Drag to turn
      </span>
    </div>
  );
}
