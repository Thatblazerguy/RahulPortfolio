/**
 * Capability map. No proficiency scores by design.
 * `seenIn` links a skill to the public projects where it is actually used.
 */
export type Capability = { id: string; index: string; title: string; blurb: string; items: string[]; seenIn: string[] };

export const capabilities: Capability[] = [
  {
    id: 'design',
    index: '01',
    title: 'Design',
    blurb: 'The primary discipline. Interfaces that make dense information feel calm.',
    items: ['UI/UX Design', 'Interface Design', 'Interaction Design', 'Prototyping', 'Visual Hierarchy', 'Design Systems', 'Data Visualisation'],
    seenIn: ['F1 Principal', 'Cricket Intelligence', 'TripWise'],
  },
  {
    id: 'engineering',
    index: '02',
    title: 'Engineering',
    blurb: 'Building the thing properly, so the design survives contact with real data.',
    items: ['React', 'JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'HTML', 'CSS', 'Tailwind CSS'],
    seenIn: ['F1 Principal', 'TripWise', 'Meeting Scribe'],
  },
  {
    id: 'product',
    index: '03',
    title: 'Product',
    blurb: 'Deciding what is worth building, and writing it down before writing code.',
    items: ['Product Thinking', 'Product Development', 'Problem Definition', 'Workflow Design', 'Technical Planning', 'Research'],
    seenIn: ['TripWise', 'Meeting Scribe', 'ReCircuit'],
  },
  {
    id: 'ai-data',
    index: '04',
    title: 'AI, Automation & Data',
    blurb: 'Models and pipelines in service of the product, never the other way round.',
    items: ['Whisper', 'Make.com', 'AI Workflows', 'SQL', 'Firebase', 'Supabase', 'MongoDB', 'Analytics'],
    seenIn: ['Meeting Scribe', 'Cricket Intelligence', 'VentureScope'],
  },
];
