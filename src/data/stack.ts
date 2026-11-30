/**
 * The technical toolkit re-sorted by what each tool is for. Every name here must
 * also appear in data/toolkit.ts (the PRD list); nothing is added that isn't there.
 * The non-technical groups (design, product) are listed as practices instead.
 */
import { toolkit } from './toolkit';

export type Lane = { id: string; label: string; use: string; tools: string[] };

export const lanes: Lane[] = [
  { id: 'interface', label: 'Interfaces', use: 'What people see and touch', tools: ['React', 'Vite', 'Tailwind CSS', 'HTML', 'CSS', 'D3.js'] },
  { id: 'languages', label: 'Languages', use: 'How the logic gets written', tools: ['Python', 'JavaScript', 'Java', 'C', 'C++'] },
  { id: 'server', label: 'Servers & shipping', use: 'APIs, services and version control', tools: ['Node.js', 'Express', 'REST APIs', 'Git', 'GitHub'] },
  { id: 'data', label: 'Data', use: 'Where it all gets stored', tools: ['PostgreSQL', 'MySQL', 'SQLite3', 'MongoDB', 'Supabase'] },
  { id: 'ai', label: 'AI & automation', use: 'Speech, voices and workflows', tools: ['Whisper', 'Resemblyzer', 'Make.com', 'AI Workflows'] },
];

/** Design and product skills from the toolkit: practices, not tools, so they sit as text. */
export const practices = toolkit.filter((g) => g.id === 'design' || g.id === 'product').flatMap((g) => g.items);

if (import.meta.env.DEV) {
  const known = new Set(toolkit.flatMap((g) => g.items));
  const stray = lanes.flatMap((l) => l.tools).filter((t) => !known.has(t));
  if (stray.length) console.error('[stack] not in data/toolkit.ts:', stray);
}
