import { fetchContributions } from './_github.js';

/**
 * GET /api/contributions — the live GitHub calendar as JSON.
 * Cached at the edge for an hour and served stale for a day while it refreshes,
 * so GitHub is hit at most about once an hour however many people visit.
 */
export default async function handler(_req, res) {
  try {
    const data = await fetchContributions();
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).json(data);
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: String(err?.message ?? err) });
  }
}
