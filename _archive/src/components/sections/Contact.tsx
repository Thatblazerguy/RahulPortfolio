import { useState } from 'react';
import { ArrowDown, ArrowUpRight, Check, Copy } from 'lucide-react';
import { Github, Linkedin } from '../interactions/BrandIcons';
import { profile } from '../../data/profile';
import { socials } from '../../data/social';
import { Magnetic } from '../interactions/Magnetic';
import { RevealLines, Reveal } from '../interactions/Reveal';

/** Sequence 06b — Contact. The fins close into a wall; a glass surface carries the CTA. */
export function Contact() {
  const [copied, setCopied] = useState(false);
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

  return (
    <section id="contact" className="contact section" data-stage="6" aria-labelledby="contact-title">
      <div className="shell">
        <div className="section-tag label">
          <span className="idx">07</span> / Contact
        </div>

        <div className="contact-surface glass">
          <span className="contact-edge" aria-hidden />
          <RevealLines
            as="h2"
            className="display contact-title balance"
            lines={[
              <span key="1" id="contact-title">
                Have an interesting
              </span>,
              <span key="2">problem?</span>,
              <span key="3" className="contact-line-2">
                Let&rsquo;s <span className="serif">build something.</span>
              </span>,
            ]}
          />

          <Reveal className="contact-body">
            <p className="lead pretty">{profile.contact.copy}</p>

            <div className="contact-email-row">
              <Magnetic strength={0.18}>
                <a href={`mailto:${profile.email}`} className="contact-email" data-cursor="link">
                  {profile.email}
                  <ArrowUpRight aria-hidden />
                </a>
              </Magnetic>
              <button type="button" className="icon-btn" onClick={copy} aria-label={copied ? 'Email address copied' : 'Copy email address'} data-cursor="link">
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? 'Email address copied to clipboard' : ''}
              </span>
            </div>

            <div className="contact-actions">
              <Magnetic>
                <a href={li.href} target="_blank" rel="noreferrer" className="btn btn-primary" data-cursor="link">
                  <Linkedin aria-hidden /> LinkedIn
                </a>
              </Magnetic>
              <Magnetic>
                <a href={gh.href} target="_blank" rel="noreferrer" className="btn btn-ghost" data-cursor="link">
                  <Github aria-hidden /> GitHub
                </a>
              </Magnetic>
              <Magnetic>
                <a href={profile.resumeUrl} download className="btn btn-ghost" data-cursor="link">
                  Résumé <ArrowDown className="arrow-d" aria-hidden />
                </a>
              </Magnetic>
            </div>
          </Reveal>

          <div className="contact-meta">
            <span className="label">
              <span className="dot" aria-hidden /> {profile.availability}
            </span>
            <span className="label">Based in {profile.location}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
