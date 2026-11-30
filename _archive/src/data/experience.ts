/**
 * Professional timeline. Titles and dates come from the PRD.
 *
 * TODO(rahul): `notes` are intentionally empty — add your genuine responsibilities
 * and contributions in your own words. The UI hides the list when it is empty,
 * so nothing invented ever ships.
 */
export type Role = { title: string; start: string; end: string; current?: boolean; notes: string[] };
export type Org = { org: string; kind: string; place?: string; roles: Role[] };

export const experience: Org[] = [
  {
    org: 'SOYL AI',
    kind: 'Professional',
    place: 'Bengaluru',
    roles: [
      { title: 'Product Manager', start: 'Sep 2026', end: 'Present', current: true, notes: [] },
      { title: 'Automation Engineer Intern', start: 'Jul 2026', end: 'Oct 2026', notes: [] },
      { title: 'Business Analyst Intern', start: 'Mar 2026', end: 'Jul 2026', notes: [] },
    ],
  },
  {
    org: 'RITMUNSOC',
    kind: 'Leadership · Model United Nations Society, RIT',
    place: 'Bengaluru',
    roles: [
      { title: 'Vice President', start: 'Apr 2026', end: 'Present', current: true, notes: [] },
      { title: 'Secretary', start: 'Sep 2025', end: 'May 2026', notes: [] },
    ],
  },
];

export const earlierLeadership = {
  org: "Our Own High School — Al Warqa'a",
  place: 'Dubai, UAE',
  roles: [
    "Wolves' Den Chief Advisor",
    'OOWMUN Secretariat',
    'Head of Administration & Grade 11 Lead',
    'Head of Operations',
    'Deputy Head of Logistics',
  ],
};
