import { useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Check, Copy } from 'lucide-react';
import { Github, Linkedin } from '../interactions/BrandIcons';
import { Magnetic } from '../interactions/Magnetic';
import { Reveal, RevealLines } from '../interactions/Reveal';
import { profile } from '../../data/profile';
import { socials } from '../../data/social';
import './contact.css';

/**
 * Closing. The glass fins reassemble behind (stage 11); the card is a pane of
 * glass whose highlight follows the pointer.
 */
export function Contact() {
  const [copied, setCopied] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const gh = socials.find((s) => s.id === 'github')!;
  const li = socials.find((s) => s.id === 'linkedin')!;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  const onMove = (e: React.PointerEvent) => {
    const el = card.current;
    if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const [first, ...rest] = profile.contact.headline.split(' ');
  const tail = rest.slice(-1).join(' ');
  const middle = rest.slice(0, -1).join(' ');

  return (
    <section id="contact" className="ct" data-stage="11" aria-labelledby="contact-title">
      <div className="shell ct-shell">
        <div ref={card} className="ct-card glass" onPointerMove={onMove}>
          <span className="ct-sheen" aria-hidden />
          <p className="label">Contact</p>
          <RevealLines
            as="h2"
            className="display ct-title balance"
            lines={[
              <span key="a" id="contact-title">
                {first} {middle}
              </span>,
              <span key="b" className="serif">
                {tail}
              </span>,
            ]}
          />

          <Reveal className="ct-body">
            <div className="ct-email-row">
              <Magnetic strength={0.16}>
                <a href={`mailto:${profile.email}`} className="ct-email" data-cursor="link">
                  {profile.email}
                  <ArrowUpRight aria-hidden />
                </a>
              </Magnetic>
              <button type="button" className="icon-btn icon-btn--light" onClick={copy} aria-label={copied ? 'Email address copied' : 'Copy email address'} data-cursor="link">
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? 'Email address copied to clipboard' : ''}
              </span>
            </div>

            <div className="ct-actions">
              <Magnetic>
                <a href={li.href} target="_blank" rel="noreferrer" className="btn btn-dark" data-cursor="link">
                  <Linkedin aria-hidden /> LinkedIn
                </a>
              </Magnetic>
              <Magnetic>
                <a href={gh.href} target="_blank" rel="noreferrer" className="btn btn-outline" data-cursor="link">
                  <Github aria-hidden /> GitHub
                </a>
              </Magnetic>
              <Magnetic>
                <a href={profile.resumeUrl} download className="btn btn-outline" data-cursor="link">
                  Résumé <ArrowDown className="arrow-d" aria-hidden />
                </a>
              </Magnetic>
            </div>
          </Reveal>
          <p className="label ct-place">Based in {profile.locationLong}</p>
        </div>
      </div>
    </section>
  );
}
