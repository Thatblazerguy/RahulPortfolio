import { useEffect } from 'react';
import { profile } from '../data/profile';

const DEFAULT_TITLE = `${profile.name} | ${profile.role}`;
const DEFAULT_DESC =
  'Rahul Rajkumar is a multidisciplinary product builder exploring UI/UX design, frontend engineering, AI, automation and digital product development.';

function setMeta(selector: string, attr: string, value: string) {
  const el = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector);
  if (el) el.setAttribute(attr, value);
}

/** Per-route title, description, canonical and OG tags. */
export function useDocumentMeta({ title, description, path = '/' }: { title?: string; description?: string; path?: string }) {
  useEffect(() => {
    const t = title ? `${title} — ${profile.name}` : DEFAULT_TITLE;
    const d = description ?? DEFAULT_DESC;
    const url = profile.siteUrl + path;
    document.title = t;
    setMeta('meta[name="description"]', 'content', d);
    setMeta('meta[property="og:title"]', 'content', t);
    setMeta('meta[property="og:description"]', 'content', d);
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('meta[name="twitter:title"]', 'content', t);
    setMeta('meta[name="twitter:description"]', 'content', d);
    setMeta('link[rel="canonical"]', 'href', url);
  }, [title, description, path]);
}
