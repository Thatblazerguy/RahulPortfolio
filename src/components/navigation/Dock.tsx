import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { spring } from 'motion';
import { BriefcaseBusiness, ChevronLeft, House, LayoutGrid, Mail, Route, UserRound, type LucideIcon } from 'lucide-react';
import { navItems, type NavItem } from '../../data/social';
import { profile } from '../../data/profile';
import { useActiveSection } from '../../hooks/useScrollProgress';
import { ChapterRail } from './ChapterRail';
import { MobileMenu, MobileTabBar } from './MobileNav';
import { useIsPhone } from '../../hooks/useIsPhone';
import { scrollToId, useNavTarget } from '../../lib/scroll';
import './dock.css';

const sectionIds = [...navItems.flatMap((n) => (n.hash ? [n.hash] : [])), 'toolkit'];

/* Springs rendered to CSS `linear()` curves, so they run on the compositor. The lens
   travels critically damped (a scroll or a click has no momentum to carry into a
   bounce); only the drop's stretch relaxes with a single wobble. */
const SPRINGS = {
  '--sn-spring': String(spring(0.42, 0)),
  '--sn-jelly': String(spring(0.45, 0.38)),
} as React.CSSProperties;

const ICONS: Record<string, LucideIcon> = {
  home: House,
  about: UserRound,
  projects: LayoutGrid,
  journey: Route,
  experience: BriefcaseBusiness,
  contact: Mail,
};
const capsuleItems = navItems.filter((n) => n.id !== 'contact');
const contactItem = navItems.find((n) => n.id === 'contact')!;
const STEP = 46; // 44px button + 2px gap

/** Quiet top bar with mark and résumé + the glass side nav (left margin; bottom edge below 861px; see dock.css). */
export function Dock() {
  const { pathname } = useLocation();
  const recruiterMode = pathname === '/recruiter';
  const phone = useIsPhone();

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
        {phone ? (
          <MobileMenu recruiterMode={recruiterMode} />
        ) : (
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
        )}
      </header>

      {pathname === '/' && <ChapterRail />}

      {/* recruiter mode is one plain page: the top-bar switch is its only navigation */}
      {!recruiterMode && (phone ? <MobileTabBar /> : <SideNav />)}
    </>
  );
}


/**
 * Vertical glass nav in the left margin. A capsule holds the destinations, with a dark
 * lens that slides (and briefly stretches, like a drop) to the current one; Contact sits
 * apart on an accent circle; inner pages get a back button on top.
 */
function SideNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onHome = pathname === '/';
  const scrolled = useActiveSection(onHome ? sectionIds : []);
  // while a nav click is scrolling, show where it's going, not every section it passes
  const target = useNavTarget();
  const active = onHome && target ? target : scrolled;
  const rail = useRef<HTMLElement>(null);

  // Toolkit belongs to the Experience entry here; the chapter rail shows it separately.
  const current = onHome
    ? active === 'toolkit'
      ? 'experience'
      : active === 'top'
        ? 'home'
        : active
    : pathname.startsWith('/work')
      ? 'projects'
      : pathname === '/about'
        ? 'about'
        : (navItems.find((n) => n.to === pathname)?.id ?? '');

  const [horizontal, setHorizontal] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)');
    const sync = () => setHorizontal(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // The lens stays where it last was when the current destination is outside the capsule,
  // so it fades out and back in place instead of flying in from the top.
  const idx = capsuleItems.findIndex((n) => n.id === current);
  const lastIdx = useRef(Math.max(0, idx));
  const [stretch, setStretch] = useState(1);
  useEffect(() => {
    if (idx < 0) return;
    const dist = Math.abs(idx - lastIdx.current);
    lastIdx.current = idx;
    if (!dist || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // stretch along the direction of travel, more for longer jumps, then let it settle
    setStretch(1 + Math.min(0.34, 0.12 + 0.06 * dist));
    const t = window.setTimeout(() => setStretch(1), 130);
    return () => clearTimeout(t);
  }, [idx]);
  const pos = (idx < 0 ? lastIdx.current : idx) * STEP;
  const squash = 1 / Math.sqrt(stretch); // keep the drop's volume
  const lensMove = horizontal ? `translateX(${pos}px)` : `translateY(${pos}px)`;
  const lensShape = horizontal ? `scale(${stretch}, ${squash})` : `scale(${squash}, ${stretch})`;

  // Labels: once one has shown, neighbours show instantly until the pointer leaves the rail.
  const warmTimer = useRef(0);
  const coolTimer = useRef(0);
  const setWarm = (on: boolean) => {
    if (rail.current) rail.current.dataset.warm = String(on);
  };
  const onItemEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(coolTimer.current);
    warmTimer.current = window.setTimeout(() => setWarm(true), 380);
  };
  const onItemLeave = () => clearTimeout(warmTimer.current);
  const onRailLeave = () => {
    clearTimeout(warmTimer.current);
    coolTimer.current = window.setTimeout(() => setWarm(false), 300);
  };
  useEffect(
    () => () => {
      clearTimeout(warmTimer.current);
      clearTimeout(coolTimer.current);
    },
    [],
  );

  const go = (hash: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (onHome) scrollToId(hash);
    else navigate(hash === 'top' ? '/' : `/#${hash}`);
  };

  const back = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate('/');
  };

  const item = (n: NavItem) => {
    const Icon = ICONS[n.id];
    const isActive = n.id === current;
    const common = {
      className: 'sn-btn',
      'aria-label': n.label,
      'data-cursor': 'link',
      onPointerEnter: onItemEnter,
      onPointerLeave: onItemLeave,
    };
    const inner = (
      <>
        <Icon aria-hidden />
        <span className="sn-tip" aria-hidden>
          {n.label}
        </span>
      </>
    );
    return n.to ? (
      <Link to={n.to} aria-current={isActive ? 'page' : undefined} {...common}>
        {inner}
      </Link>
    ) : (
      <a href={n.hash === 'top' ? '/' : `/#${n.hash}`} onClick={go(n.hash!)} aria-current={isActive ? 'location' : undefined} {...common}>
        {inner}
      </a>
    );
  };

  return (
    <nav ref={rail} className="sidenav" aria-label="Primary" style={SPRINGS} onPointerLeave={onRailLeave}>
      {!onHome && (
        <div className="sn-solo sn-back" data-lg="nav">
          <button type="button" className="sn-btn" aria-label="Back" onClick={back} data-cursor="link" onPointerEnter={onItemEnter} onPointerLeave={onItemLeave}>
            <ChevronLeft aria-hidden />
            <span className="sn-tip" aria-hidden>
              Back
            </span>
          </button>
        </div>
      )}

      <ul className="sn-capsule" data-lg="nav" data-lg-lens=".sn-lens">
        <li className="sn-lens" aria-hidden data-hidden={idx < 0} data-stretch={stretch !== 1} style={{ transform: lensMove }}>
          <i style={{ transform: lensShape }} />
        </li>
        {capsuleItems.map((n) => (
          <li key={n.id}>{item(n)}</li>
        ))}
      </ul>

      <div className="sn-solo sn-contact" data-lg="nav" data-lg-tone="accent">{item(contactItem)}</div>
    </nav>
  );
}
