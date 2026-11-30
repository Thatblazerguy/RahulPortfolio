import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { navItems } from '../../data/social';
import { profile } from '../../data/profile';
import { useActiveSection } from '../../hooks/useScrollProgress';
import { ChapterRail } from './ChapterRail';
import { scrollToId } from '../../lib/scroll';
import './dock.css';

const sectionIds = [...navItems.flatMap((n) => (n.hash ? [n.hash] : [])), 'toolkit'];

/** Floating glass dock (bottom-centre) + quiet top bar with mark and résumé. */
export function Dock() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onHome = pathname === '/';
  const recruiterMode = pathname === '/recruiter';
  const active = useActiveSection(onHome ? sectionIds : []);
  const [hidden, setHidden] = useState(false);

  // Hide the dock while scrolling down fast through the hero, reveal on scroll up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setHidden(y > last + 4 && y > window.innerHeight * 0.4 && y < document.body.scrollHeight - window.innerHeight * 1.5);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (hash: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (onHome) scrollToId(hash);
    else navigate(hash === 'top' ? '/' : `/#${hash}`);
  };

  // Toolkit belongs to the Experience entry in the compact nav; the chapter rail shows it separately.
  const current = onHome ? (active === 'toolkit' ? 'experience' : active) : pathname.startsWith('/work') ? 'projects' : (navItems.find((n) => n.to === pathname)?.id ?? '');

  return (
    <>
      <header className="topbar">
        <Link to="/" className="mark" aria-label={`${profile.name} — home`} data-cursor="link">
          <span className="mark-fins" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span className="mark-name">
            Rahul <span className="dim">Rajkumar</span>
          </span>
        </Link>
        <div className="topbar-right">
          <Link
            to={recruiterMode ? '/' : '/recruiter'}
            className="rmode"
            role="switch"
            aria-checked={recruiterMode}
            aria-label="Recruiter mode"
            title={recruiterMode ? 'Back to the full portfolio' : 'A one-page summary for recruiters'}
            data-cursor="link"
          >
            <span className="rmode-track" aria-hidden>
              <i />
            </span>
            <span className="rmode-label">Recruiter mode</span>
          </Link>
          <span className="topbar-status">
            <span className="dot" aria-hidden />
            <span>{profile.location}</span>
          </span>
          <a className="topbar-link" href={profile.resumeUrl} download data-cursor="link">
            Résumé ↓
          </a>
        </div>
      </header>

      {onHome && <ChapterRail />}

      {/* recruiter mode is one plain page: the top-bar switch is its only navigation */}
      {!recruiterMode && (
        <nav className="dock-wrap" data-hidden={hidden} aria-label="Primary">
          <ul className="dock glass">
            {navItems.map((item) => {
              const isActive = item.to ? current === item.id : current === item.hash;
              const inner = (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="dock-active"
                      className="dock-active"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 32,
                      }}
                    />
                  )}
                  <span className="dock-label">{item.label}</span>
                </>
              );
              return (
                <li key={item.id} data-nav={item.id}>
                  {item.to ? (
                    <Link to={item.to} className="dock-item" aria-current={isActive ? 'page' : undefined} data-cursor="link">
                      {inner}
                    </Link>
                  ) : (
                    <a
                      href={item.hash === 'top' ? '/' : `/#${item.hash}`}
                      onClick={go(item.hash!)}
                      className="dock-item"
                      aria-current={isActive ? 'location' : undefined}
                      data-cursor="link"
                    >
                      {inner}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}
