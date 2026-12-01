import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDown,
  BriefcaseBusiness,
  ChevronRight,
  FileText,
  House,
  LayoutGrid,
  Mail,
  Menu,
  Route,
  UserRound,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { spring } from "motion";
import { profile } from "../../data/profile";
import { useActiveSection } from "../../hooks/useScrollProgress";
import { scrollToId, useNavTarget } from "../../lib/scroll";
import "./mobile-nav.css";

/**
 * Phone navigation. A compact glass tab bar at the bottom (Home, About, Projects, Journey in one
 * capsule with a dark lens on the current chapter, Contact on its own accent circle, as on
 * the desktop SideNav) that minimises while reading, and a menu button in the top bar for
 * everything else (Toolkit, Experience, recruiter mode, résumé).
 */

type Tab = { id: string; label: string; hash: string; Icon: LucideIcon };
const TABS: Tab[] = [
  { id: "top", label: "Home", hash: "top", Icon: House },
  { id: "about", label: "About", hash: "about", Icon: UserRound },
  { id: "projects", label: "Projects", hash: "projects", Icon: LayoutGrid },
  { id: "journey", label: "Journey", hash: "journey", Icon: Route },
  { id: "contact", label: "Contact", hash: "contact", Icon: Mail },
];
// 'toolkit' and 'experience' have no tab: while they are in view, no tab is lit.
const SECTION_IDS = [
  "top",
  "about",
  "projects",
  "journey",
  "toolkit",
  "experience",
  "contact",
] as const;
const NONE: readonly string[] = [];

function useGoTo() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (hash: string) => {
    if (pathname === "/") scrollToId(hash);
    else navigate(hash === "top" ? "/" : `/#${hash}`);
  };
}

/* Springs rendered to CSS linear() curves (compositor). The bar changes shape many
   times a visit, so both are quick and critically damped; only the lens's stretch
   relaxes with a small wobble. */
const TAB_SPRINGS = {
  "--mt-spring": String(spring(0.36, 0)),
  "--mt-jelly": String(spring(0.4, 0.32)),
} as React.CSSProperties;

const SLOT = 44; // icon button
const GAP = 2;
const PAD = 4;
const STEP = SLOT + GAP;
const CAPSULE_TABS = TABS.length - 1; // every tab but Contact, which has its own circle
const CAPSULE_W = PAD * 2 + SLOT * CAPSULE_TABS + GAP * (CAPSULE_TABS - 1);
const MINI_W = SLOT + PAD * 2; // the capsule closed down to one circle
const SHIFT = (CAPSULE_W - MINI_W) / 2; // keeps the minimised pair centred

/** What the minimised bar shows: the current chapter's icon, tab or not. */
const NOW_ICONS: Record<string, LucideIcon> = {
  top: House,
  about: UserRound,
  projects: LayoutGrid,
  journey: Route,
  toolkit: Wrench,
  experience: BriefcaseBusiness,
  contact: Mail,
};

/**
 * Minimise while reading downwards (the capsule closes in around the current chapter and
 * Contact tucks in beside it); open again on an upward scroll, near either end of the
 * page, or on a tap. A tap holds it open until the next deliberate scroll down.
 */
function useMinimizeOnScroll() {
  const [mini, setMini] = useState(false);
  const hold = useRef(0); // scroll position a tap opened it at
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const check = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - last;
      if (Math.abs(dy) < 6) return;
      const nearEnd =
        y > document.documentElement.scrollHeight - window.innerHeight * 1.6;
      if (y < window.innerHeight * 0.5 || nearEnd || dy < 0) setMini(false);
      else if (!hold.current || y > hold.current + 48) {
        hold.current = 0;
        setMini(true);
      }
      last = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  const open = () => {
    hold.current = window.scrollY || 1;
    setMini(false);
  };
  return [mini, open] as const;
}

export function MobileTabBar() {
  const { pathname } = useLocation();
  const onHome = pathname === "/";
  const scrolled = useActiveSection(onHome ? SECTION_IDS : NONE);
  // while a nav click is scrolling, show where it's going, not every section it passes
  const target = useNavTarget();
  const active = onHome && target ? target : scrolled;
  const [mini, expand] = useMinimizeOnScroll();
  const go = useGoTo();

  const current = onHome
    ? active
    : pathname.startsWith("/work")
      ? "projects"
      : pathname === "/about"
        ? "about"
        : "";
  const capsule = TABS.filter((t) => t.id !== "contact");
  const contact = TABS.find((t) => t.id === "contact")!;
  const idx = capsule.findIndex((t) => t.id === current);
  const slot = Math.max(0, idx); // where the lens sits (and what the minimised bar keeps)

  // the lens stretches along its path when it jumps between tabs, then settles
  const last = useRef(slot);
  const [stretch, setStretch] = useState(1);
  useEffect(() => {
    const dist = Math.abs(slot - last.current);
    last.current = slot;
    if (!dist || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    setStretch(1 + Math.min(0.3, 0.12 + 0.06 * dist));
    const t = window.setTimeout(() => setStretch(1), 120);
    return () => clearTimeout(t);
  }, [slot]);

  // Minimised: clip the capsule to the lens's circle and slide that circle to the
  // capsule's left edge; Contact slides left to meet it. Transform + clip-path only.
  const left = slot * STEP;
  const right = CAPSULE_W - (left + MINI_W);
  const slide = { transform: `translateX(${mini ? SHIFT - left : 0}px)` };
  const clip = {
    clipPath: mini
      ? `inset(0 ${right}px 0 ${left}px round 999px)`
      : "inset(0 0px 0 0px round 999px)",
  };
  const NowIcon = NOW_ICONS[current] ?? House;

  return (
    <nav
      className="mtab"
      data-mini={mini}
      aria-label="Primary"
      style={TAB_SPRINGS}
      onFocus={() => mini && expand()}
    >
      <div className="mtab-capsule" style={slide}>
        <div className="mtab-clip" style={clip} data-lg="nav" data-lg-lens=".mtab-lens">
          <span
            className="mtab-lens"
            aria-hidden
            data-on={idx >= 0 || mini}
            data-stretch={stretch !== 1}
            style={{ transform: `translateX(${left}px)` }}
          >
            <i
              style={{
                transform: `scale(${stretch}, ${1 / Math.sqrt(stretch)})`,
              }}
            />
            {/* minimised, the lens names the current chapter even when it has no tab */}
            <NowIcon className="mtab-now" />
          </span>
          {capsule.map(({ id, label, hash, Icon }) => (
            <a
              key={id}
              href={hash === "top" ? "/" : `/#${hash}`}
              className="mtab-item"
              aria-label={label}
              aria-current={id === current ? "location" : undefined}
              tabIndex={mini ? -1 : undefined}
              onClick={(e) => {
                e.preventDefault();
                go(hash);
              }}
            >
              <Icon aria-hidden />
            </a>
          ))}
          {/* while minimised the whole circle is one target: tap to open the bar */}
          <button
            type="button"
            className="mtab-expand"
            aria-label="Show navigation"
            tabIndex={mini ? 0 : -1}
            onClick={expand}
          />
        </div>
      </div>

      <a
        href={`/#${contact.hash}`}
        className="mtab-contact"
        data-lg="nav"
        data-lg-tone="accent"
        aria-label={contact.label}
        aria-current={current === "contact" ? "location" : undefined}
        style={{
          transform: mini ? `translateX(${-SHIFT}px)` : "translateX(0)",
        }}
        onClick={(e) => {
          e.preventDefault();
          go(contact.hash);
        }}
      >
        <Mail aria-hidden />
      </a>
    </nav>
  );
}

type Row = { label: string; Icon: LucideIcon; hint?: string } & (
  { hash: string } | { to: string } | { href: string; download?: boolean }
);

export function MobileMenu({ recruiterMode }: { recruiterMode: boolean }) {
  const [open, setOpen] = useState(false);
  const go = useGoTo();
  const { pathname } = useLocation();
  const sheetId = useId();
  const sheet = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Close on route change, Escape, and give the sheet focus while it is open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    sheet.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const rows: Row[] = [
    { label: "Toolkit & awards", Icon: Wrench, hash: "toolkit" },
    { label: "Experience", Icon: BriefcaseBusiness, hash: "experience" },
    recruiterMode
      ? { label: "Leave recruiter mode", Icon: FileText, to: "/" }
      : {
          label: "Recruiter mode",
          Icon: FileText,
          to: "/recruiter",
          hint: "One-page summary",
        },
    {
      label: "Download résumé",
      Icon: ArrowDown,
      href: profile.resumeUrl,
      download: true,
    },
  ];

  const close = () => setOpen(false);

  return (
    <>
      <button
        ref={button}
        type="button"
        className="mmenu-btn"
        aria-expanded={open}
        aria-controls={sheetId}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      <div
        className="mmenu-scrim"
        data-open={open}
        onClick={close}
        aria-hidden
      />
      <div
        ref={sheet}
        id={sheetId}
        className="mmenu"
        data-open={open}
        role="dialog"
        aria-modal="false"
        aria-label="Menu"
        inert={!open}
      >
        <ul>
          {rows.map((r) => {
            const inner = (
              <>
                <r.Icon className="mmenu-icon" aria-hidden />
                <span className="mmenu-label">
                  {r.label}
                  {r.hint && <small>{r.hint}</small>}
                </span>
                <ChevronRight className="mmenu-go" aria-hidden />
              </>
            );
            return (
              <li key={r.label}>
                {"hash" in r ? (
                  <a
                    href={`/#${r.hash}`}
                    className="mmenu-row"
                    onClick={(e) => {
                      e.preventDefault();
                      close();
                      go(r.hash);
                    }}
                  >
                    {inner}
                  </a>
                ) : "to" in r ? (
                  <Link to={r.to} className="mmenu-row" onClick={close}>
                    {inner}
                  </Link>
                ) : (
                  <a
                    href={r.href}
                    download={r.download}
                    className="mmenu-row"
                    onClick={close}
                  >
                    {inner}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
