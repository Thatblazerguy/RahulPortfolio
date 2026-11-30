/**
 * Recruiter mode (/recruiter): the one-page summary for hiring teams.
 * Every line comes from Rahul's résumé (Placement Season, Nov 2026) or from the
 * verified project data in projects.ts. Education, links and certifications are
 * read from their own data files.
 */
export type Win = { value: string; label: string; detail: string };
export type RecruiterRole = { title: string; period: string; current?: boolean; points: string[] };
export type ProjectPitch = { slug: string; pitch: string; proof: string };

export const recruiter = {
  /** Shown under the name. */
  headline: 'Computer Science undergraduate working across product and engineering.',
  /**
   * TODO(rahul): set the roles and dates you're open to, e.g.
   * 'Product and software engineering internships · Summer 2027'. Leave null to hide the line.
   */
  openTo: null as string | null,
  updated: 'Nov 2026',

  wins: [
    {
      value: '3 roles',
      label: 'in 6 months at SOYL AI',
      detail: 'Business Analyst Intern (Mar 2026), then Automation Engineer Intern (Jul), then Product Manager (Sep).',
    },
    { value: '25%', label: 'less manual prospecting', detail: 'Cut by a hotel lead-generation scraper I built at SOYL AI.' },
    { value: 'Runner-up', label: 'Adhikshana 3.0, TAPMI', detail: 'Against colleges and business schools across Karnataka.' },
    { value: 'Winner', label: 'Best Freshers Team', detail: 'College hackathon, 100+ participating teams (Dec 2024).' },
    { value: 'VP', label: 'RITMUNSOC', detail: 'Promoted from Secretary to Vice President for leadership contributions.' },
    { value: '8.66', label: 'CGPA out of 10', detail: 'B.E. Computer Science and Engineering, Ramaiah Institute of Technology.' },
  ] satisfies Win[],

  experience: {
    org: 'SOYL AI Pvt. Ltd.',
    place: 'Bengaluru',
    roles: [
      {
        title: 'Product Manager',
        period: 'Sep 2026 — Present',
        current: true,
        points: [
          'Lead school outreach for the Future Builders Program, an end-to-end entrepreneurship programme.',
          'Run programme planning, outreach pipeline tracking and follow-ups for go-to-market execution, coordinating the marketing team across stakeholders.',
        ],
      },
      {
        title: 'Automation Engineer Intern',
        period: 'Jul 2026 — Oct 2026',
        points: [
          'Built a hotel lead-generation scraper that cut manual prospecting time by 25%.',
          'Built a Make.com automation that analyses competitor findings.',
        ],
      },
      {
        title: 'Business Analyst Intern',
        period: 'Mar 2026 — Jul 2026',
        points: [
          'Worked with the CEO and CTO on strategic and product decisions during the early growth stage.',
          'Ran TAM / SAM / SOM sizing and competitive analysis, and turned the findings into business intelligence reports.',
        ],
      },
    ] satisfies RecruiterRole[],
  },

  /** Strongest proof first. Names, years and links come from projects.ts. */
  projects: [
    {
      slug: 'f1-principal',
      pitch: 'Formula 1 team-management game with a live race engine and its own pit-strategy models.',
      proof: 'Strategy calls finished 0.63 places better per car than the planner over 200 races, at ~55 µs per decision instead of ~113 ms.',
    },
    {
      slug: 'cricket-intelligence',
      pitch: 'Cricket analytics platform: scouting, matchups, a match simulator and a win-probability engine.',
      proof: '23,241 matches and 11.7M deliveries ingested; every metric computed from the ball-by-ball data.',
    },
    {
      slug: 'meeting-scribe',
      pitch: 'Turns a meeting recording into formal minutes, with decisions, action items and owners.',
      proof: 'Transcription, speaker detection and minutes all run on the device: zero cloud calls.',
    },
    {
      slug: 'venturescope',
      pitch: 'AI venture-intelligence platform that finds gaps between research activity and products on the market.',
      proof: 'Multi-agent pipeline over research papers, GitHub activity and market signals, with D3 dashboards and an AI copilot.',
    },
    {
      slug: 'tripwise',
      pitch: 'Trip planner that ranks destinations, builds day-by-day itineraries and fits them to a budget.',
      proof: 'Uses live flight and hotel prices with labelled sources, and never falls back to mocked fares.',
    },
  ] satisfies ProjectPitch[],

  /** Résumé skill groups, condensed. */
  skills: [
    { label: 'Product', items: 'Product management, market research, go-to-market, stakeholder management' },
    { label: 'Languages', items: 'C, Java, JavaScript, HTML, CSS' },
    { label: 'Frameworks & tools', items: 'React, Vite, Node.js, Express, D3.js, Tailwind CSS, REST APIs, Git' },
    { label: 'Databases', items: 'PostgreSQL, MySQL, MongoDB, SQLite3' },
  ],

  leadership: [
    'Vice President, RITMUNSOC (formerly Secretary): organises MUN conferences and public speaking events.',
    "Deputy Head Boy, House Prefect and House Captain at Our Own High School, Al Warqa'a, Dubai.",
  ],
} as const;
