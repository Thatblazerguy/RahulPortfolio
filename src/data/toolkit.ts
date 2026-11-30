/** Technical toolkit, grouped. Taken from the PRD; no proficiency scores by design. */
export type ToolGroup = { id: string; label: string; items: string[] };

export const toolkit: ToolGroup[] = [
  { id: 'design', label: 'Design', items: ['UI/UX Design', 'Interface Design', 'Prototyping', 'Interaction Design'] },
  { id: 'frontend', label: 'Frontend & Development', items: ['React', 'Vite', 'Tailwind CSS', 'Express', 'Node.js', 'REST APIs', 'Git', 'GitHub', 'D3.js'] },
  { id: 'programming', label: 'Programming', items: ['C', 'C++', 'Java', 'JavaScript', 'Python', 'HTML', 'CSS'] },
  { id: 'data', label: 'Databases', items: ['MySQL', 'SQLite3', 'MongoDB', 'PostgreSQL', 'Supabase'] },
  { id: 'ai', label: 'AI & Automation', items: ['Whisper', 'Resemblyzer', 'Make.com', 'AI Workflows'] },
  { id: 'product', label: 'Product & Business', items: ['Product Management', 'Market Research', 'Go-to-Market', 'Stakeholder Management'] },
];
