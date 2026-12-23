import { routes } from './data/routes';
import { defineMiddleware } from 'astro:middleware';
import { canIndex, isPrivatePath } from './lib/seo';
import { getSecret } from 'astro:env/server';
import { readContentDraft, verifyContentPreview } from './server/content-preview';
import { editorialPages, isEditorialKind } from './lib/editorial';

export const onRequest = defineMiddleware(async (context, next) => {
  const preview = context.url.searchParams.has('cmsPreview');
  if (preview) {
    const verified = verifyContentPreview(context.url.searchParams, getSecret('SWASTIK_CMS_PREVIEW_SECRET'));
    const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
    const route = verified && isEditorialKind(verified.kind) ? editorialPages[verified.kind].route : '/contact/';
    if (!verified || context.url.pathname !== route) return new Response('Preview link is invalid or expired.', { status: 403, headers });
    try {
      const draft = await readContentDraft(verified.kind, verified.id);
      context.locals.cmsPreview = verified.kind;
      if (draft.settings) context.locals.siteSettings = draft.settings;
      if (draft.contact) context.locals.contactPage = draft.contact;
      if (draft.editorial) context.locals.editorialDraft = draft.editorial;
    } catch { return new Response('This draft is temporarily unavailable. Open a new preview from the editor.', { status: 503, headers }); }
  }
  const response = await next();
  const indexable = canIndex({ site: context.site, development: import.meta.env.DEV,
    deploymentEnvironment: import.meta.env.VERCEL_ENV, forceNoindex: import.meta.env.SWASTIK_SEO_NOINDEX });
  if (preview || !indexable || isPrivatePath(context.url.pathname) || response.status >= 400) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  if (preview) {
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
  }
  // Only anonymous public pages. Never cache drafts, forms, APIs or error responses.
  if (import.meta.env.PROD && !context.isPrerendered && context.request.method === 'GET' && response.status === 200
    && !preview && !context.url.search && !context.request.headers.has('authorization')
    && !context.request.headers.has('cookie') && !response.headers.has('set-cookie')
    && !/private|no-store/i.test(response.headers.get('Cache-Control') ?? '')
    && Object.values(routes).some(route => route === context.url.pathname)) {
    response.headers.set('Vercel-CDN-Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
  }
  return response;
});
