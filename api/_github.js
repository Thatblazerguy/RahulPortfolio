/**
 * Reads a public GitHub contribution calendar. Shared by the Vercel function
 * (api/contributions.js), the Vite dev middleware and scripts/fetch-contributions.mjs.
 * The leading underscore keeps Vercel from treating this file as a route.
 */

/** The only account this site reports on; the endpoint takes no username so it can't be used as a proxy. */
export const GITHUB_USER = 'Thatblazerguy';

/**
 * @typedef {{ date: string, count: number, level: number }} Day
 * @typedef {{ user: string, total: number, fetchedAt: string, days: Day[] }} Contributions
 */

/** @returns {Promise<Contributions>} */
export async function fetchContributions(user = GITHUB_USER, { timeoutMs = 8000 } = {}) {
  const res = await fetch(`https://github.com/users/${user}/contributions`, {
    headers: { 'user-agent': 'portfolio-contributions' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return parseContributions(await res.text(), user);
}

/** @returns {Contributions} */
export function parseContributions(html, user = GITHUB_USER) {
  // Tooltips carry the counts: "3 contributions on May 2nd." / "No contributions on …"
  const counts = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|\d+) contributions? on/g)) {
    counts.set(m[1], m[2] === 'No' ? 0 : Number(m[2]));
  }

  /** @type {Day[]} */
  const days = [];
  for (const m of html.matchAll(/<td\b[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const tag = m[0];
    const date = tag.match(/data-date="([^"]+)"/)?.[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    if (!date) continue;
    days.push({ date, count: counts.get(id) ?? 0, level: Number(tag.match(/data-level="(\d)"/)?.[1] ?? 0) });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 300) throw new Error(`Only parsed ${days.length} days; GitHub's markup may have changed.`);

  const headline = html.match(/js-contribution-activity-description[^>]*>\s*([\d,]+)\s*contributions/);
  const total = headline ? Number(headline[1].replace(/,/g, '')) : days.reduce((s, d) => s + d.count, 0);

  return { user, total, fetchedAt: new Date().toISOString(), days };
}
