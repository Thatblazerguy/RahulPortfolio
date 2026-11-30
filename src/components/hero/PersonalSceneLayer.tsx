import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { hasWebGL } from '../../lib/quality';
import { sceneStore } from '../../lib/sceneStore';
import { PHONE_QUERY } from '../../hooks/useIsPhone';
import type { PersonalGlassInstallationProps } from '../../scenes/personal/PersonalGlassInstallation';
import './scene-layer.css';

const PersonalGlassInstallation = lazy(() => import('../../scenes/personal/PersonalGlassInstallation'));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Hosts the light installation. A poster rendered from the real scene shows
 * instantly (and is the permanent fallback without WebGL); the live canvas
 * fades in over it once ready.
 */
export function PersonalSceneLayer({
  active = true,
  variant = 'fixed',
  poster = true,
  ...props
}: PersonalGlassInstallationProps & { variant?: 'fixed' | 'contained'; poster?: boolean }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const posterRef = useRef<HTMLPictureElement>(null);
  useEffect(() => setOk(hasWebGL()), []);

  // Without WebGL the poster is the installation: let it step back in reading sections too.
  useEffect(() => {
    if (ok !== false || variant !== 'fixed') return;
    const phone = window.matchMedia(PHONE_QUERY);
    const onScroll = () => {
      const st = sceneStore.stage;
      // hero → full; exhibition / journey / toolkit → faint; contact finale → back.
      // Phones: the installation is hero-only, so the poster leaves with the hero.
      const o = phone.matches
        ? Math.max(0, Math.min(1, 1 - (st - 1.2) / 0.8))
        : st <= 1.2 ? 1 : st >= 10.6 ? 0.9 : st >= 2.2 ? 0.2 : 1 - (st - 1.2) * 0.8;
      if (posterRef.current) posterRef.current.style.opacity = String(o);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ok, variant]);

  return (
    <div className={`pgi pgi--${variant}`} data-ready={ready} aria-hidden>
      {poster && (
      <picture ref={posterRef} className="pgi-poster">
        <source media="(max-width: 719px)" srcSet="/images/hero/installation-poster-mobile.webp" />
        <img src="/images/hero/installation-poster.webp" alt="" decoding="async" fetchPriority="high" />
      </picture>
      )}
      {ok && (
        <Boundary>
          <Suspense fallback={null}>
            <PersonalGlassInstallation {...props} active={active} className="pgi-canvas" onReady={() => setTimeout(() => setReady(true), 120)} />
          </Suspense>
        </Boundary>
      )}
    </div>
  );
}
