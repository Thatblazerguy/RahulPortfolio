import { profile } from './profile';

export type Social = { id: 'github' | 'linkedin' | 'email'; label: string; handle: string; href: string };

export const socials: Social[] = [
  { id: 'github', label: 'GitHub', handle: '@Thatblazerguy', href: 'https://github.com/Thatblazerguy' },
  { id: 'linkedin', label: 'LinkedIn', handle: 'rahul-rajkumar', href: 'https://www.linkedin.com/in/rahul-rajkumar-893143345/' },
  { id: 'email', label: 'Email', handle: profile.email, href: `mailto:${profile.email}` },
];

/** Dock entries: `hash` scrolls to a section on the landing page, `to` opens its own route. */
export type NavItem = { id: string; label: string; hash?: string; to?: string };

export const navItems: NavItem[] = [
  { id: 'home', label: 'Home', hash: 'top' },
  // chapter 02 on the landing page; the full story lives at /about, linked from there
  { id: 'about', label: 'About', hash: 'about' },
  { id: 'projects', label: 'Projects', hash: 'projects' },
  { id: 'journey', label: 'Journey', hash: 'journey' },
  { id: 'experience', label: 'Experience', hash: 'experience' },
  { id: 'contact', label: 'Contact', hash: 'contact' },
];

/** The six chapters, for the progress rail. */
export const chapters = [
  { n: '01', label: 'Introduction', hash: 'top' },
  { n: '02', label: 'About', hash: 'about' },
  { n: '03', label: 'Projects', hash: 'projects' },
  { n: '04', label: 'Journey', hash: 'journey' },
  { n: '05', label: 'Toolkit', hash: 'toolkit' },
  { n: '06', label: 'Experience', hash: 'experience' },
] as const;
