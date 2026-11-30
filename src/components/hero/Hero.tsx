import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Github, Linkedin } from '../interactions/BrandIcons';
import { profile } from '../../data/profile';
import { socials } from '../../data/social';
import { Magnetic } from '../interactions/Magnetic';
import { RevealLines, Reveal } from '../interactions/Reveal';
import { scrollToId } from '../../lib/scroll';
import { useIsPhone } from '../../hooks/useIsPhone';
import './hero.css';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Chapter 01. A 210vh section with a sticky stage; its scroll progress drives
 * stage 0 → 1 of the persistent glass installation (fins part, ball drifts,
 * car turns, camera approaches). The installation itself lives on the page.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  // Phones: one screen, no pin. The copy simply scrolls away (fading it over the
  // glass left ghost copies of the headline), and the scene steps back as it leaves.
  const phone = useIsPhone();
  const still = reduce || phone;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  // Function transforms keep these on the JS path (native ScrollTimeline mis-maps sticky ranges).
  const copyY = useTransform(scrollYProgress, (v) => (still ? 0 : -90 * v));
  const copyOpacity = useTransform(scrollYProgress, (v) => (still ? 1 : 1 - clamp01((v - 0.5) / 0.3)));
  const hintOpacity = useTransform(scrollYProgress, (v) => 1 - clamp01(v / 0.12));
  const progress = useTransform(scrollYProgress, (v) => `${v * 100}%`);

  const gh = socials.find((s) => s.id === 'github')!;
  const li = socials.find((s) => s.id === 'linkedin')!;

  return (
    <section
      id="top"
      ref={ref}
      className="hero"
      data-stage="1"
      data-stage-mode={phone ? 'leave' : 'pin'}
      data-stage-span={phone ? 2 : undefined}
      aria-labelledby="hero-title"
    >
      <div className="hero-stage">
        <motion.div className="hero-scrim" style={{ opacity: copyOpacity }} aria-hidden />

        <motion.div className="hero-inner shell" style={{ y: copyY }}>
          <motion.div style={{ opacity: copyOpacity }}>
            <Reveal immediate delay={0.1}>
              <p className="hero-name" aria-hidden>
                {profile.name}
              </p>
            </Reveal>
            <Reveal immediate delay={0.15} className="hero-meta">
              <span className="label">{profile.role}</span>
              <span className="label">{profile.location}</span>
            </Reveal>

            <RevealLines
              as="h1"
              immediate
              delay={0.3}
              stagger={0.12}
              className="display hero-title"
              lines={[
                <span key="a">Many disciplines.</span>,
                <span key="b">One obsession.</span>,
                <span key="c" className="hero-title-sub">
                  Building <span className="serif hero-serif">better products.</span>
                </span>,
              ]}
            />
            <span id="hero-title" className="sr-only">
              {profile.name}, {profile.role}. {profile.hero.headline.join(' ')}
            </span>

            <div className="hero-foot">
              <Reveal immediate delay={0.75} className="hero-copy">
                <p className="lead pretty">{profile.hero.description}</p>
              </Reveal>

              <Reveal immediate delay={0.9} className="hero-actions">
                <Magnetic>
                  <a
                    href="#projects"
                    className="btn btn-dark"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToId('projects');
                    }}
                    data-cursor="link"
                  >
                    Explore my work <ArrowRight className="arrow-r" aria-hidden />
                  </a>
                </Magnetic>
                <Magnetic>
                  <a href={profile.resumeUrl} download className="btn btn-outline" data-cursor="link">
                    Download résumé <ArrowDown className="arrow-d" aria-hidden />
                  </a>
                </Magnetic>
                <span className="hero-socials">
                  <a href={gh.href} target="_blank" rel="noreferrer" className="icon-btn icon-btn--light" aria-label="GitHub (opens in a new tab)" data-cursor="link">
                    <Github aria-hidden />
                  </a>
                  <a href={li.href} target="_blank" rel="noreferrer" className="icon-btn icon-btn--light" aria-label="LinkedIn (opens in a new tab)" data-cursor="link">
                    <Linkedin aria-hidden />
                  </a>
                </span>
              </Reveal>
            </div>
          </motion.div>
        </motion.div>

        <motion.div className="hero-rail shell" aria-hidden style={{ opacity: copyOpacity }}>
          <span className="label">
            <span className="idx chapter-n">01</span> / Introduction
          </span>
          <motion.span className="hero-scroll label" style={{ opacity: hintOpacity }}>
            <span className="hero-scroll-line">
              <i />
            </span>
            Scroll through the glass
          </motion.span>
          <span className="label hero-coords">12.97° N — 77.59° E</span>
        </motion.div>

        <div className="hero-progress" aria-hidden>
          <motion.i style={{ height: progress }} />
        </div>
      </div>
    </section>
  );
}
