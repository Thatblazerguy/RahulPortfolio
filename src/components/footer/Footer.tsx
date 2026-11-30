import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { profile } from '../../data/profile';
import { socials } from '../../data/social';
import './footer.css';

/** Compact footer: one line of links, credit and back-to-top. */
export function Footer() {
  const toTop = () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <footer className="footer">
      <div className="shell footer-row">
        <span className="label">
          © {new Date().getFullYear()} {profile.name}
        </span>
        <nav aria-label="Social" className="footer-links">
          <Link to="/about" className="ulink label" data-cursor="link">
            About
          </Link>
          {socials.map((s) => (
            <a key={s.id} href={s.href} target={s.id === 'email' ? undefined : '_blank'} rel="noreferrer" className="ulink label" data-cursor="link">
              {s.label}
            </a>
          ))}
          <a href={profile.resumeUrl} download className="ulink label" data-cursor="link">
            Résumé
          </a>
        </nav>
        <button type="button" className="footer-top label" onClick={toTop} data-cursor="link">
          Back to top <ArrowUp size={13} aria-hidden />
        </button>
      </div>
    </footer>
  );
}
