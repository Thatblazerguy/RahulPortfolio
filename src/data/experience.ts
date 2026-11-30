/**
 * Professional experience (SOYL AI) and, separately, extracurricular leadership.
 * MUNSOC is leadership, never employment.
 */
export type Role = { title: string; start: string; end: string; current?: boolean; notes: string[] };

export const employer = {
  org: 'SOYL AI Pvt. Ltd.',
  place: 'Bengaluru, India',
  period: 'Mar 2026 — Present',
  /** Listed oldest → newest so the progression reads left to right. */
  roles: [
    {
      title: 'Business Analyst Intern',
      start: 'Mar 2026',
      end: 'Jul 2026',
      notes: [
        'Worked with the CEO and CTO on strategic and product decisions.',
        'TAM / SAM / SOM research and competitive analysis.',
        'Maintained customer and market databases; prepared BI reports.',
      ],
    },
    {
      title: 'Automation Engineer Intern',
      start: 'Jul 2026',
      end: 'Oct 2026',
      notes: [
        'Built a Make.com automation to analyse competitor findings.',
        'Built a hotel lead-generation scraper.',
        'Cut manual prospecting time by 25%.',
      ],
    },
    {
      title: 'Product Manager',
      start: 'Sep 2026',
      end: 'Present',
      current: true,
      notes: [
        'Leads school outreach for the Future Builders entrepreneurship programme.',
        'Coordinates marketing scheduling, timelines and deliverables.',
        'Runs programme planning and outreach pipeline tracking.',
        'Coordinates cross-functional stakeholders for go-to-market execution.',
      ],
    },
  ] satisfies Role[],
};

export const leadership = {
  club: {
    org: 'RITMUNSOC',
    note: 'Model United Nations Society, Ramaiah Institute of Technology',
    roles: [
      { title: 'Vice President', period: 'Current' },
      { title: 'Secretary', period: 'Former' },
    ],
  },
  school: {
    org: "Our Own High School, Al Warqa'a",
    roles: ['Deputy Head Boy', 'House Prefect', 'House Captain'],
    /** Organisational roles from the earlier brief. */
    organising: ["Wolves' Den Chief Advisor", 'OOWMUN Secretariat', 'Head of Administration', 'Head of Operations'],
  },
};
