import { routes } from '../data/routes.ts';

export const defaultSocialImage = {
  src: '/images/redesign/hero-1920.webp',
  alt: 'Swastik — an architectural concept of a stone, timber and glass pavilion beside a reflecting pool.',
  width: 1920,
  height: 1080,
  type: 'image/webp',
};

export interface SocialImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  type?: string;
}

export interface IndexingSettings {
  site?: URL;
  development: boolean;
  deploymentEnvironment?: string;
  forceNoindex?: string;
}

export function canIndex({ site, development, deploymentEnvironment, forceNoindex }: IndexingSettings) {
  return Boolean(site) && !development && !['preview', 'development'].includes(deploymentEnvironment ?? '') && forceNoindex !== 'true';
}

export function isPrivatePath(pathname: string) {
  return /^\/(?:preview|api)(?:\/|$)/.test(pathname);
}

export function canonicalUrl(pathname: string, site: URL) {
  const path = '/' + pathname.split(/[?#]/, 1)[0]!.replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  return new URL(path === '/' ? path : `${path.replace(/\/$/, '')}/`, site.origin).href;
}

const xmlEscape = (value: string) => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[char]!);

export function sitemapXml(site: URL, projectSlugs: string[]) {
  const paths: string[] = [...Object.values(routes)];
  for (const slug of projectSlugs) {
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) paths.push(`${routes.projects}${slug}/`);
  }
  const urls = [...new Set(paths.map(path => canonicalUrl(path, site)))];
  if (urls.length > 50000) throw new Error('The portfolio needs a sitemap index.');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${xmlEscape(url)}</loc></url>`).join('\n')}\n</urlset>\n`;
}

export function robotsText(site: URL | undefined, indexable: boolean) {
  if (!site) return 'User-agent: *\nDisallow: /\n';
  // Preview pages carry noindex headers; allow crawling so those directives can be read.
  return `User-agent: *\nAllow: /\nDisallow: /api/\n${indexable ? `\nSitemap: ${new URL('/sitemap.xml', site).href}\n` : ''}`;
}

interface BusinessDetails {
  name?: string;
  phone?: string;
  email?: string;
  instagram?: string;
  address?: { street?: string; city?: string; region?: string; postcode?: string; country?: string };
}

export function structuredData({ site, pathname, title, description, areas, business }: {
  site: URL; pathname: string; title: string; description: string; areas: readonly string[]; business: BusinessDetails;
}) {
  const canonical = canonicalUrl(pathname, site);
  const base = site.origin;
  const address = business.address;
  const hasAddress = address?.street && address.city && address.region && address.postcode && /^[A-Z]{2}$/.test(address.country ?? '');
  const phone = business.phone?.replace(/[\s().-]/g, '');
  const organization = {
    '@type': hasAddress ? 'LocalBusiness' : 'Organization',
    '@id': `${base}/#organization`,
    name: business.name || 'Swastik',
    url: `${base}/`,
    description: 'Interior execution for architects and interior designers.',
    logo: { '@type': 'ImageObject', url: `${base}/brand/swastik-mark.png` },
    areaServed: areas.map(name => ({ '@type': 'City', name })),
    ...(phone && /^\+?\d{7,15}$/.test(phone) ? { telephone: phone } : {}),
    ...(business.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(business.email) ? { email: business.email } : {}),
    ...(business.instagram && /^[a-z0-9._]{1,30}$/i.test(business.instagram)
      ? { sameAs: [`https://www.instagram.com/${business.instagram}/`] } : {}),
    ...(hasAddress ? { address: {
      '@type': 'PostalAddress', streetAddress: address.street, addressLocality: address.city,
      addressRegion: address.region, postalCode: address.postcode, addressCountry: address.country,
    } } : {}),
  };
  const graph: Record<string, unknown>[] = [organization, {
    '@type': 'WebSite', '@id': `${base}/#website`, url: `${base}/`, name: business.name || 'Swastik',
    publisher: { '@id': `${base}/#organization` }, inLanguage: 'en-IN',
  }, {
    '@type': pathname === routes.contact ? 'ContactPage' : pathname === routes.about ? 'AboutPage' : 'WebPage',
    '@id': `${canonical}#webpage`, url: canonical, name: title, description, inLanguage: 'en-IN',
    isPartOf: { '@id': `${base}/#website` }, about: { '@id': `${base}/#organization` },
  }];
  if (canonical !== `${base}/`) {
    const labels: Record<string, string> = {
      [routes.architects]: 'For Architects', [routes.services]: 'Services', [routes.process]: 'Our Process',
      [routes.projects]: 'Projects', [routes.about]: 'About', [routes.contact]: 'Contact',
    };
    const crumbs = [{ name: 'Home', item: `${base}/` }];
    if (pathname.startsWith(routes.projects) && pathname !== routes.projects) crumbs.push({ name: 'Projects', item: `${base}${routes.projects}` });
    crumbs.push({ name: labels[new URL(canonical).pathname] ?? title.replace(/\s*[—|]\s*Swastik$/, ''), item: canonical });
    graph.push({ '@type': 'BreadcrumbList', '@id': `${canonical}#breadcrumbs`,
      itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

export const jsonLd = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
