#!/usr/bin/env node
/**
 * Writes the GitHub contribution calendar to src/data/contributions.json. That file
 * is the fallback the page shows until (or if) the live /api/contributions answers.
 * Runs automatically before every build (`prebuild`); with --soft a failed fetch
 * keeps the existing snapshot instead of failing the build.
 *
 *   node scripts/fetch-contributions.mjs [--soft]
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fetchContributions } from '../api/_github.js';

const soft = process.argv.includes('--soft');
const out = fileURLToPath(new URL('../src/data/contributions.json', import.meta.url));

try {
  const data = await fetchContributions();
  await writeFile(out, JSON.stringify(data) + '\n');
  console.log(`contributions: ${data.user} ${data.total} across ${data.days.length} days → src/data/contributions.json`);
} catch (err) {
  if (!soft) throw err;
  console.warn(`contributions: refresh skipped (${err.message}); keeping the existing snapshot.`);
}
