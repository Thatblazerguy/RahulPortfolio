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
  // Cisco: completed 2026-11-09 (cert IDs 351ad0f9…, ac38a6ea…). Linked to the certificate PDFs in public/certificates/.
  {
    id: 'cisco-pt-exploring',
    issuer: 'Cisco Networking Academy',
    title: 'Exploring Networking with Cisco Packet Tracer',
    url: '/certificates/cisco-exploring-networking-packet-tracer.pdf',
  },
  {
    id: 'cisco-pt-start',
    issuer: 'Cisco Networking Academy',
    title: 'Getting Started with Cisco Packet Tracer',
    url: '/certificates/cisco-getting-started-packet-tracer.pdf',
  },
  { id: 'nptel-dbms', issuer: 'NPTEL', title: 'Database Systems' },
  { id: 'nptel-dms', issuer: 'NPTEL', title: 'Discrete Mathematical Structures' },
];
