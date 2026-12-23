import type { APIRoute } from 'astro';
import { canIndex, robotsText } from '../lib/seo';

export const GET: APIRoute = ({ site }) => new Response(robotsText(site, canIndex({
  site, development: import.meta.env.DEV, deploymentEnvironment: import.meta.env.VERCEL_ENV,
  forceNoindex: import.meta.env.SWASTIK_SEO_NOINDEX,
})), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
