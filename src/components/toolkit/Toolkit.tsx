import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Award, BadgeCheck, Trophy, Users } from 'lucide-react';
import { Reveal, RevealLines } from '../interactions/Reveal';
import { achievements } from '../../data/achievements';
import { certifications } from '../../data/certifications';
import GlassFolder, { type ArtRecipe, type FolderArt, type FolderFile } from '@/components/ui/glass-folder-cards';
import { StackConsole } from './StackConsole';
import './toolkit.css';
import './stack-console.css';

const ICONS = { adhikshana: Trophy, hackathon: Award, ritmunsoc: Users, school: Users } as Record<string, typeof Trophy>;

/** Back panel of the awards folder: the site's blue and violet folded through ink. */
const AWARDS_ART: ArtRecipe = {
  style: 'marble',
  colors: ['#0b0e16', '#1c2a4d', '#548bff', '#e9eefb', '#9278dc', '#2a2140', '#c9d6ff'],
  scale: 0.7,
  warp: 3.3,
  angle: -0.4,
  gloss: 0.5,
  veins: 0.45,
};

/** The two competition results get a picture; the leadership roles stay as paper. */
const AWARD_SHEET_ART: Record<string, FolderFile['art']> = {
  adhikshana: 'ember',
  hackathon: {
    style: 'streak',
    colors: ['#eef3ff', '#9fbcff', '#548bff', '#1b2a52', '#0b0e16', '#6f8fe0', '#e9eefb'],
    scale: 0.7,
    warp: 1.5,
    angle: 0.5,
    gloss: 0.2,
  },
};

/** Fit the folder to its column: 340px at most, leaving room for the open fan to spread. */
function useFitWidth<T extends HTMLElement>(max = 340) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(max);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.min(max, Math.floor(e.contentRect.width) - 40)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [max]);
  return [ref, w] as const;
}

/**
 * A glass folder over a plain list of the same items. The folder is the object to
 * play with; the list keeps every fact readable without opening anything. Picking a
 * file in the open folder marks its row.
 */
function Folio({
  id,
  title,
  folderLabel,
  art,
  seed,
  appearDelay = 0,
  files,
  ids,
  children,
}: {
  id: string;
  title: string;
  folderLabel: string;
  art: FolderArt;
  seed: number;
  appearDelay?: number;
  files: FolderFile[];
  ids: string[];
  children: (active: string | null) => ReactNode;
}) {
  const [stageRef, width] = useFitWidth<HTMLDivElement>();
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className="tk-folio" role="group" aria-labelledby={`tk-${id}-title`}>
      <p className="label tk-sub" id={`tk-${id}-title`}>
        {title}
      </p>
      <div ref={stageRef} className="tk-folder-stage">
        <GlassFolder
          label={folderLabel}
          art={art}
          seed={seed}
          files={files}
          action="none"
          width={width}
          appearDelay={appearDelay}
          onOpenChange={(o) => !o && setActive(null)}
          onFileSelect={(_, i) => setActive(ids[i] ?? null)}
        />
        <p className="label tk-folder-hint" aria-hidden>
          <span className="tk-hint-fine">Hover to lean · click to open</span>
          <span className="tk-hint-touch">Tap to open</span>
        </p>
      </div>
      <ul className="tk-ledger">{children(active)}</ul>
    </div>
  );
}

/** Chapter 05. Toolkit, awards and certifications in one compact technical sheet. */
export function Toolkit() {
  return (
    <section id="toolkit" className="tk section" data-stage="9" aria-labelledby="toolkit-title">
      <div className="shell">
        <header className="tk-head">
          <p className="label">
            <span className="tk-idx chapter-n">05</span> / Technology, awards &amp; certifications
          </p>
          <RevealLines
            as="h2"
            className="h2 tk-title"
            lines={[
              <span key="a" id="toolkit-title">
                Tools, recognition
              </span>,
              <span key="b">
                and <span className="serif">credentials.</span>
              </span>,
            ]}
          />
        </header>

        {/* Toolkit: commit log + the stack, sorted by use, in one pane of liquid glass. */}
        <StackConsole />

        <div className="tk-split">
          <Folio
            id="awards"
            title="Awards & achievements"
            folderLabel="Awards"
            art={AWARDS_ART}
            seed={7}
            files={[...achievements].reverse().map((a) => ({ name: a.title, meta: a.tag, art: AWARD_SHEET_ART[a.id] }))}
            ids={[...achievements].reverse().map((a) => a.id)}
          >
            {(active) =>
              achievements.map((a, i) => {
                const Icon = ICONS[a.id] ?? Award;
                return (
                  <Reveal
                    as="li"
                    key={a.id}
                    delay={i * 0.05}
                    className={`tk-row tk-row--${a.id}${active === a.id ? ' is-active' : ''}`}
                  >
                    <span className="tk-row-icon" aria-hidden>
                      <Icon />
                    </span>
                    <span className="tk-row-body">
                      <span className="tk-row-kind label">
                        {a.kind}
                        {a.meta && <span className="tk-row-meta"> · {a.meta}</span>}
                      </span>
                      <h3 className="tk-row-title">{a.title}</h3>
                      <p className="tk-row-detail">{a.detail}</p>
                    </span>
                  </Reveal>
                );
              })
            }
          </Folio>

          <Folio
            id="certs"
            title="Certifications"
            folderLabel="Certificates"
            art="glacier"
            seed={4}
            appearDelay={140}
            files={[...certifications].reverse().map((c) => ({ name: c.title, meta: c.issuer, href: c.url }))}
            ids={[...certifications].reverse().map((c) => c.id)}
          >
            {(active) =>
              certifications.map((c, i) => {
                const body = (
                  <>
                    <span className="tk-row-icon" aria-hidden>
                      <BadgeCheck />
                    </span>
                    <span className="tk-row-body">
                      <span className="tk-row-kind label">{c.issuer}</span>
                      <h3 className="tk-row-title">{c.title}</h3>
                    </span>
                  </>
                );
                return (
                  <Reveal
                    as="li"
                    key={c.id}
                    delay={i * 0.05}
                    className={`tk-row tk-row--cert${active === c.id ? ' is-active' : ''}`}
                  >
                    {c.url ? (
                      <a className="tk-row-link" href={c.url} target="_blank" rel="noreferrer" data-cursor="link">
                        {body}
                      </a>
                    ) : (
                      body
                    )}
                  </Reveal>
                );
              })
            }
          </Folio>
        </div>
      </div>
    </section>
  );
}
