/**
 * The /about page. Every fact here comes from Rahul's résumé
 * (Placement Season, Nov 2026) or was confirmed by him on 2026-11-30.
 * Education, roles, awards and certifications are read from their own data files.
 */
export const about = {
  portrait: {
    src: '/images/profile/rahul.webp',
    alt: 'Rahul Rajkumar in a grey suit and black shirt, standing in a courtyard among tall green plants.',
    width: 1100,
    height: 1467,
  },

  /** Chapter 02 on the landing page: a short hello that points to /about. Same facts as below. */
  intro: {
    headline: { first: "Hi, I'm Rahul.", second: 'Nice to', accent: 'meet you.' },
    lead: 'A Computer Science undergraduate at Ramaiah Institute of Technology and a Product Manager at SOYL AI in Bengaluru.',
    body: "I grew up in Dubai, and I like work where product thinking and engineering meet.",
    facts: [
      { k: 'Grew up in', v: 'Dubai' },
      { k: 'Based in', v: 'Bengaluru' },
      { k: 'Off the clock', v: 'F1, cricket & MUN' },
    ],
    hook: 'Scroll more to explore',
  },

  /** Second line: plain words, then the editorial (Orange Avenue) accent. */
  headline: { first: 'Curious by nature.', second: 'A builder', accent: 'by choice.' },

  lead: "I'm Rahul, a Computer Science undergraduate at Ramaiah Institute of Technology and a Product Manager at SOYL AI in Bengaluru.",

  paragraphs: [
    "I grew up in Dubai and spent ten years at Our Own High School, Al Warqa'a, before moving to Bengaluru in 2024 for university.",
    'At SOYL AI I started as a Business Analyst Intern working alongside the CEO and CTO on market research and strategy, moved into automation engineering, and now lead school outreach for the Future Builders Program as Product Manager.',
    'Outside work I build products of my own, from a Formula 1 team-management simulator to an AI venture-intelligence platform. I like work where product thinking and engineering meet.',
    "Away from the screen I follow Formula 1 and cricket closely, and I'm Vice President of RITMUNSOC, where I help run MUN conferences and public speaking events.",
  ],

  interests: [
    { title: 'Formula 1 & motorsport', note: 'Race strategy, team management, and the reason F1 Principal exists.' },
    { title: 'Cricket & analytics', note: 'Watching the game, then reading the numbers behind it.' },
    { title: 'MUN & public speaking', note: 'From Secretary to Vice President of RITMUNSOC.' },
  ],

  /** Technical skills, exactly as grouped on the résumé. */
  skills: [
    { label: 'Languages', items: ['C', 'Java', 'HTML', 'CSS', 'JavaScript'] },
    { label: 'Frameworks & tools', items: ['React', 'Vite', 'Express', 'Node.js', 'D3.js', 'Tailwind CSS', 'REST APIs', 'Git', 'GitHub'] },
    { label: 'Databases', items: ['MySQL', 'SQLite3', 'MongoDB', 'PostgreSQL'] },
    { label: 'Product & business', items: ['Product Management', 'Market Research', 'Go-to-Market', 'Stakeholder Management'] },
    { label: 'Coursework', items: ['Data Structures', 'Algorithm Design', 'OOP', 'Database Systems', 'Operating Systems', 'Unix'] },
  ],
} as const;
