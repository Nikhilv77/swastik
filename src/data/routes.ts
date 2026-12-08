export const routes = {
  home: '/',
  architects: '/for-architects/',
  services: '/services/',
  process: '/process/',
  projects: '/projects/',
  about: '/about/',
  contact: '/contact/',
} as const;

export const navigation = [
  { label: 'Home', href: routes.home },
  { label: 'For Architects', href: routes.architects },
  { label: 'Services', href: routes.services },
  { label: 'Process', href: routes.process },
  { label: 'Projects', href: routes.projects },
  { label: 'About', href: routes.about },
] as const;

export function isCurrentRoute(pathname: string, href: string) {
  return pathname.replace(/\/$/, '') === href.replace(/\/$/, '');
}
