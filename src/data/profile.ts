/**
 * Single source of truth for personal details.
 * Everything here comes from Rahul's PRD or his public GitHub profile.
 */
export const profile = {
  name: 'Rahul Rajkumar',
  firstName: 'Rahul',
  role: 'Design-led Product Builder',
  location: 'Bengaluru, India',
  locationLong: 'Bengaluru, Karnataka, India',
  email: 'rahulrajkumar07@outlook.com',
  /** Replace with your production domain once deployed (also update index.html, robots.txt, sitemap.xml). */
  siteUrl: 'https://rahulrajkumar.vercel.app',
  /** TODO(rahul): drop your real résumé at public/resume/Rahul-Rajkumar-Resume.pdf (the current file is a placeholder). */
  resumeUrl: '/resume/Rahul-Rajkumar-Resume.pdf',

  hero: {
    headline: ['Many disciplines.', 'One obsession.', 'Building better products.'],
    description: 'A multidisciplinary product builder exploring design, technology and engineering.',
  },

  interests: ['UI/UX Design', 'Product Interface Design', 'Frontend Engineering', 'Digital Product Development', 'AI and Automation', 'Data Analytics', 'Sports Technology'],

  contact: {
    headline: "Let's build something interesting.",
  },
} as const;
