import type { APIRoute } from 'astro';
import { listPublishedProjects } from '../server/projects';
import { sitemapXml } from '../lib/seo';

export const prerender = false;

export const GET: APIRoute = async ({ site }) => {
  if (!site) return new Response('Set SWASTIK_SITE_HOST to enable the public sitemap.', {
    status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '300' },
  });
  try {
    const projects = await listPublishedProjects();
    return new Response(sitemapXml(site, projects.map(project => project.slug)), {
      headers: { 'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600' },
    });
  } catch {
    return new Response('Sitemap temporarily unavailable.', {
      status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '300' },
    });
  }
};
