import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { Github } from '../interactions/BrandIcons';
import type { Project } from '../../data/projects';
import { sceneStore } from '../../lib/sceneStore';
import { ScribeArtwork, TripwiseArtwork } from './Artworks';

type Props = { project: Project; i: number; active: boolean; onActive: (i: number) => void };

/**
 * One exhibit in the Selected Work sequence. Asymmetric split: metadata on one
 * side, a layered stack of real interface screenshots at different depths on the other.
 */
export function ProjectFeature({ project: p, i, active, onActive }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { margin: '-45% 0px -45% 0px' });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const depth = (n: number) => (reduce ? 0 : n);
  const yBack = useTransform(scrollYProgress, [0, 1], [depth(70), depth(-70)]);
  const yMid = useTransform(scrollYProgress, [0, 1], [depth(30), depth(-30)]);
  const yFront = useTransform(scrollYProgress, [0, 1], [depth(130), depth(-130)]);
  const scale = useTransform(scrollYProgress, [0.1, 0.5], [reduce ? 1 : 0.94, 1]);

  useEffect(() => {
    if (inView) {
      onActive(i);
      sceneStore.activeProject = i;
      sceneStore.accent = p.accent;
    }
  }, [inView, i, onActive, p.accent]);

  const flip = i % 2 === 1;
  const href = `/work/${p.slug}`;
  const [a, b, c] = p.previews;

  return (
    <article ref={ref} className={`exhibit${flip ? ' exhibit--flip' : ''}`} data-active={active} aria-labelledby={`p-${p.slug}`}>
      <div className="exhibit-meta">
        <div className="exhibit-index">
          <span className="exhibit-num">{p.index}</span>
          <span className="label">{p.category}</span>
        </div>

        <h3 id={`p-${p.slug}`} className="exhibit-title">
          <Link to={href} data-cursor="link">
            {p.name}
          </Link>
        </h3>
        <p className="exhibit-tagline serif">{p.tagline}</p>
        <p className="exhibit-summary pretty">{p.summary}</p>

        <dl className="exhibit-facts">
          <div>
            <dt className="label">Year</dt>
            <dd>{p.year}</dd>
          </div>
          <div>
            <dt className="label">Role</dt>
            <dd>{p.role}</dd>
          </div>
          <div className="exhibit-stack">
            <dt className="label">Stack</dt>
            <dd>
              {p.stack.slice(0, 6).map((s) => (
                <span key={s} className="chip">
                  {s}
                </span>
              ))}
            </dd>
          </div>
        </dl>

        <div className="exhibit-actions">
          <Link to={href} className="btn btn-primary" data-cursor="link">
            Read case study <ArrowUpRight className="arrow-r" aria-hidden />
          </Link>
          {p.links.live && (
            <a href={p.links.live} target="_blank" rel="noreferrer" className="btn btn-ghost" data-cursor="link">
              Live demo <ArrowUpRight aria-hidden />
            </a>
          )}
          {p.links.github && (
            <a href={p.links.github} target="_blank" rel="noreferrer" className="icon-btn" aria-label={`${p.name} on GitHub (opens in a new tab)`} data-cursor="link">
              <Github aria-hidden />
            </a>
          )}
          {p.links.privateNote && (
            <span className="exhibit-private label">
              <Lock aria-hidden size={12} /> Private repository
            </span>
          )}
        </div>
      </div>

      <Link to={href} className="exhibit-visual" aria-label={`Open the ${p.name} case study`} data-cursor="view" data-cursor-label="Open" tabIndex={-1}>
        <motion.div className="exhibit-stage" style={{ scale }}>
          {a ? (
            <>
              <motion.figure className="frame exhibit-img exhibit-img--main" style={{ y: yMid }}>
                <img src={a.src} alt={a.alt} loading="lazy" decoding="async" width={1600} height={1000} />
              </motion.figure>
              {b && (
                <motion.figure className="frame exhibit-img exhibit-img--back" style={{ y: yBack }}>
                  <img src={b.src} alt={b.alt} loading="lazy" decoding="async" width={1600} height={1000} />
                </motion.figure>
              )}
              {c && (
                <motion.figure className="frame exhibit-img exhibit-img--front" style={{ y: yFront }}>
                  <img src={c.src} alt={c.alt} loading="lazy" decoding="async" width={1600} height={1000} />
                </motion.figure>
              )}
            </>
          ) : (
            <motion.div className="exhibit-art" style={{ y: yMid }}>
              {p.theme === 'scribe' ? <ScribeArtwork /> : <TripwiseArtwork />}
            </motion.div>
          )}
          <span className="exhibit-accent" style={{ background: p.accent }} aria-hidden />
        </motion.div>
      </Link>
    </article>
  );
}
