/**
 * Academic journey: UAE → Bengaluru. Values come from the PRD and the résumé.
 * CGPA confirmed by Rahul on 2026-11-30 as 8.66 (résumé). Edit it here only;
 * every component reads it from this file.
 */
export const cgpa = { value: '8.66', scale: '10', label: 'Current reported CGPA' };

export const journeyHeadline = ['Different places.', 'Different experiences.', 'One continuous journey.'];

export const school = {
  name: "Our Own High School, Al Warqa'a",
  place: "Al Warqa'a, Dubai, UAE",
  years: '2014 — 2024',
  results: [
    { label: 'Class X', value: '93.2', unit: '%', board: 'CBSE' },
    { label: 'Class XII', value: '89.4', unit: '%', board: 'CBSE' },
  ],
  leadership: ['Deputy Head Boy', 'House Prefect', 'House Captain'],
};

export const university = {
  name: 'Ramaiah Institute of Technology',
  course: 'B.E. Computer Science and Engineering',
  place: 'Bengaluru, Karnataka, India',
  years: '2024 — 2028',
};

/** Great-circle distance Dubai → Bengaluru (computed from the coordinates below). */
export const routeDistance = '≈ 2,700 km';

export const places = {
  dubai: { label: 'Dubai', country: 'UAE', lat: 25.2, lon: 55.27, coords: '25.20° N — 55.27° E' },
  bengaluru: { label: 'Bengaluru', country: 'India', lat: 12.97, lon: 77.59, coords: '12.97° N — 77.59° E' },
};
