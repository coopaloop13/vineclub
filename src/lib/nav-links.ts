export interface NavLink {
  href: string;
  label: string;
}

export const navLinks: NavLink[] = [
  { href: '/about', label: 'About' },
  { href: '/membership', label: 'Membership' },
  { href: '/mastermind', label: 'Mastermind' },
  { href: '/events', label: 'Events' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
];
