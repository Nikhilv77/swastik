# Technical SEO

## Implemented locally

- Shared canonical URLs, Open Graph and Twitter card metadata on all public pages. Existing architectural concept imagery is labelled as such in social-image alternative text. Published project pages use their own cover image when available.
- `/sitemap.xml` lists the seven public pages and current published CMS projects. Publishing or unpublishing a project updates the next sitemap response without a rebuild; the CDN cache can take up to five minutes to refresh. Drafts, API endpoints and preview links are excluded. If the CMS cannot be read, the endpoint returns a retryable 503 rather than silently dropping the portfolio.
- `/robots.txt` advertises the sitemap only for a configured production build.
- Business, website, page and breadcrumb JSON-LD uses the configured canonical domain. Business contact fields match the public contact settings; service areas come from `src/data/site.ts`.
- Local development, Vercel Preview / Development builds, and draft preview routes receive `noindex` directives. Draft previews retain their existing access controls.
- Optional Search Console HTML-tag verification on the homepage.

## Set the final domain

Set `SWASTIK_SITE_HOST` to the final hostname only, for example `www.your-domain.com`, then rebuild. Do not include a scheme, path, query or trailing slash. Both Astro configuration and SEO metadata use this setting, including when it is defined in local `.env`.

Until the hostname is set, pages remain `noindex`, no localhost / guessed canonical URLs are emitted, robots disallows crawling, and the sitemap returns HTTP 503 with an explanation. This deliberately keeps the unconfigured build out of search. The previous `swastik-pied.vercel.app` hostname has not been assumed to be the new production domain.

Vercel Preview and Development builds stay `noindex` even if the production hostname is configured. For another staging host, set `SWASTIK_SEO_NOINDEX=true` before building. The robots file does not block configured previews from being crawled, so their `noindex` directive can be read; robots rules do not replace access controls.

## Business information

The current schema uses `Organization` with the supplied public phone/email and confirmed service areas. It does not invent an office location, opening hours, ratings or prices. To emit `LocalBusiness`, provide all five verified public office address settings in `.env.example`: street, city, region, postcode and two-letter country code. Rebuild after changing these public settings. Service areas alone are not an office address.

## Search Console and launch verification

After the final domain is live, add it in Search Console and use Google's ownership verification. If using an HTML tag, set `PUBLIC_GOOGLE_SITE_VERIFICATION` to the issued verification value and rebuild. Submit `/sitemap.xml` and inspect the public homepage and a published project URL. Search Console registration and live URL validation have not been performed locally.

## Validation

Run `node --test tests/seo.test.mjs`, `npm run check`, and `VERCEL=1 npm run build`. Local production-fixture checks cover all seven pages, tracking-query removal, schema / social tags, published CMS project updates, preview exclusions and CMS outage responses. Example domains used by fixtures are never written into the site's `.env`.

References: [Astro environment settings](https://docs.astro.build/en/guides/environment-variables/), [Google sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing), [local business data](https://developers.google.com/search/docs/appearance/structured-data/local-business), and [Open Graph](https://ogp.me/).
