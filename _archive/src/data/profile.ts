/**
 * Single source of truth for personal details.
 * Everything here is verified from the PRD or Rahul's public GitHub profile.
 */
export const profile = {
  name: 'Rahul Rajkumar',
  firstName: 'Rahul',
  role: 'Design-led Product Engineer',
  discipline: 'Design-led engineering',
  location: 'Bengaluru, India',
  locationLong: 'Bengaluru, Karnataka, India',
  /** Public email listed on github.com/Thatblazerguy */
  email: 'rahulrajkumar07@outlook.com',
  /** Replace with your production domain once deployed (also update index.html, robots.txt, sitemap.xml). */
  siteUrl: 'https://rahulrajkumar.vercel.app',
  /** Drop your real résumé at public/resume/Rahul-Rajkumar-Resume.pdf */
  resumeUrl: '/resume/Rahul-Rajkumar-Resume.pdf',
  portrait: {
    src: '/images/profile/rahul.webp',
    alt: 'Portrait of Rahul Rajkumar in a dark blazer, standing outdoors among green plants.',
  },
  /** TODO(rahul): set your real availability. */
  availability: 'Open to interesting conversations',

  hero: {
    headline: ['Designing ideas.', 'Engineering experiences.'],
    intro: "I'm Rahul, a multidisciplinary product builder exploring design, technology, sports and digital experiences.",
  },
  headline: ['Many disciplines.', 'One obsession.', 'Building better products.'],
  tagline: 'Designing ideas. Engineering experiences.',
  intro:
    "I'm a multidisciplinary product builder exploring the intersection of design, technology and engineering. I enjoy turning complex ideas into intuitive, functional and visually compelling digital experiences.",

  education: {
    degree: 'Bachelor of Engineering',
    field: 'Computer Science and Engineering',
    school: 'Ramaiah Institute of Technology',
    years: '2024 — 2028',
  },

  about: {
    headline: ['Curious by nature.', 'A builder by choice.'],
    paragraphs: [
      "I'm a Computer Science undergraduate at Ramaiah Institute of Technology with an interest in the many ways technology can solve problems.",
      'I enjoy exploring different disciplines, from designing interfaces and developing software to experimenting with AI, automation and data.',
      "I'm particularly interested in creating digital products that are not only technically functional but also thoughtful, intuitive and enjoyable to use.",
      'Outside technology, I\'m interested in motorsport, cricket, sports analytics and leadership activities.',
    ],
    interests: ['Formula 1 & motorsport strategy', 'Cricket & sports analytics', 'Local-first AI', 'Interface design', 'Model UN & leadership'],
    /** From Rahul's GitHub profile README */
    principle: 'Real problem in, computed numbers out.',
  },

  contact: {
    headline: ['Have an interesting problem?', "Let's build something."],
    copy: 'Always interested in good ideas, interesting products and opportunities to create something meaningful.',
  },
} as const;
