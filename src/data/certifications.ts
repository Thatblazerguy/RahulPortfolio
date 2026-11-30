/**
 * Certifications from the PRD.
 * `url` links a verified credential page. SnowPro verified 2026-11-30 on achieve.snowflake.com
 * (issued 2026-05-03, expires 2028-05-03). NPTEL entries are deliberately left unlinked.
 */
export type Certification = { id: string; issuer: string; title: string; url?: string };

export const certifications: Certification[] = [
  {
    id: 'snowpro',
    issuer: 'Snowflake',
    title: 'SnowPro Associate: Platform Certification',
    url: 'https://achieve.snowflake.com/36e3f7b7-9b71-4fc7-8a05-0d45132adef1',
  },
  { id: 'nptel-dbms', issuer: 'NPTEL', title: 'Database Systems' },
  { id: 'nptel-dms', issuer: 'NPTEL', title: 'Discrete Mathematical Structures' },
];
