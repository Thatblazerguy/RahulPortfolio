/**
 * Design process. The "In practice" lines point to genuine, verifiable artefacts
 * in Rahul's public repositories — no invented research or results.
 */
export type Stage = { id: string; n: string; title: string; verb: string; body: string; covers: string[]; practice: string };

export const stages: Stage[] = [
  {
    id: 'understand',
    n: '01',
    title: 'Understand',
    verb: 'Define the real problem',
    body: 'Before any screen, write down who it is for, what they are trying to do and what “good” would look like. The problem statement is the first design artefact.',
    covers: ['Problem definition', 'User requirements'],
    practice: 'TripWise was built from a written PRD — “2-Week Build on a Free Stack” — with acceptance criteria the tests still reference.',
  },
  {
    id: 'explore',
    n: '02',
    title: 'Explore',
    verb: 'Widen before narrowing',
    body: 'Look at how others solve it, collect constraints and keep several directions alive long enough to compare them honestly.',
    covers: ['Research', 'Constraints', 'Alternatives'],
    practice: 'ReCircuit started as a content & concept document — problem, audiences and every line of copy — before any layout existed.',
  },
  {
    id: 'structure',
    n: '03',
    title: 'Structure',
    verb: 'Give information a shape',
    body: 'Decide what belongs together, what comes first and how people move between it. Good structure makes the interface feel obvious later.',
    covers: ['Information architecture', 'User flows'],
    practice: 'Cricket Performance Intelligence groups dozens of views into six clear areas: Overview, Players, Matches, Competitions, Markets, System.',
  },
  {
    id: 'design',
    n: '04',
    title: 'Design',
    verb: 'Hierarchy, then aesthetics',
    body: 'Wireframe the hierarchy, then commit to a visual language with rules: type scale, colour roles, radius, motion. Constraints are what make it coherent.',
    covers: ['Wireframing', 'Visual design', 'Interaction design'],
    practice: 'TripWise’s tokens allow exactly two corner styles — sharp 0px or a full pill — and one chromatic surface.',
  },
  {
    id: 'build',
    n: '05',
    title: 'Build',
    verb: 'Prototype in the real medium',
    body: 'Build it in code early, with real data. Many design problems only show up when the numbers are real and the screen is live.',
    covers: ['Prototyping', 'Development'],
    practice: 'F1P’s live pit wall and quick sim share one pace model, so the interface always shows what the engine actually computed.',
  },
  {
    id: 'refine',
    n: '06',
    title: 'Refine',
    verb: 'Measure, then iterate',
    body: 'Test it, find where it fails, and fix the cause rather than the symptom. Iteration is where good becomes trustworthy.',
    covers: ['Iteration', 'Evaluation'],
    practice: 'CPI’s first win-probability model was close to a coin flip; an ablation found why, and v2 was rebuilt and evaluated on unseen matches.',
  },
];
