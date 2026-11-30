/** Verified achievements from the PRD. Do not add anything that is not listed there. */
/** `tag` is the short label printed on the file's tab in the glass folder. */
export type Achievement = { id: string; kind: string; title: string; detail: string; meta?: string; tag: string };

export const achievements: Achievement[] = [
  {
    id: 'adhikshana',
    tag: 'Runner-up',
    kind: 'Runner-up',
    title: 'Adhikshana 3.0',
    detail: 'TAPMI Bengaluru. Competed against colleges and business schools across Karnataka.',
  },
  {
    id: 'hackathon',
    tag: 'Winner · Dec 2024',
    kind: 'Winner',
    title: 'Best Freshers Team',
    detail: 'College hackathon. Won among 100+ participating teams.',
    meta: 'Dec 2024',
  },
  {
    id: 'ritmunsoc',
    tag: 'RITMUNSOC',
    kind: 'Leadership recognition',
    title: 'Secretary → Vice President',
    detail: 'Promoted at RITMUNSOC for leadership contributions.',
  },
  {
    id: 'school',
    tag: 'School',
    kind: 'School leadership',
    title: 'Deputy Head Boy',
    detail: 'Also House Prefect and House Captain.',
  },
];
