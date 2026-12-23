# Quality review — 20 December 2026

The current content and design were retained. The baseline audit is recorded below; the subsequent quality-fix results are listed first.

## Current spam-protection decision

The owner subsequently chose to postpone hosted Redis. Live production submissions now permit the existing basic process-local counter when Redis is unset; honeypot, origin, input/body-size checks and timeout handling remain. The five-attempt limit is not shared across Vercel instances and resets on restarts. Configured Redis failures still block submission. The earlier strict-Redis results below are historical; Redis activation is no longer a launch prerequisite. This adjustment passed the updated 27-test suite, Astro diagnostics, production builds and a no-email production-endpoint check.

## Follow-up fixes completed

- Updated Astro to 7.5.2, the Node adapter to 11.2.1 and the Vercel adapter to 12.0.2. Scoped the Vercel routing dependency to patched path-to-regexp 6.3.0.
- Updated Strapi/database to 5.67.0. Its Vite is now 6.4.6; compatible scoped overrides select semver 7.8.6, ws 8.23.4 and DOMPurify 3.5.1.
- Website diagnostics and both Node/Vercel production builds pass. The CMS admin build passes; startup, database migrations and health check pass against a separate disposable SQLite database. `/admin` returns 200 and the unauthenticated portfolio API returns 401. The existing CMS database was not migrated or modified by this test.
- Added a keyboard-operable homepage Pause/Resume motion button. Homepage animation setup now tears down its observers, ticker, scroll triggers, transforms and SplitType wrappers when paused or reduced motion is enabled. Reduced-motion changes are observed during the session. Slideshow hover/focus pause attaches to its interactive parent region. Background tabs pause animation work.
- Homepage anchor scrolling reads the rendered navbar height instead of assuming 64px.
- Enquiry requests have a 30-second deadline, preserve form contents on failure and never retry automatically.
- Added production shared rate limiting through private Upstash REST settings, with atomic increment/expiry and bounded provider requests. Missing production settings or provider failures return 503. Local development and localhost preview retain their local counter.

### Follow-up verification

All 26 automated email, SMTP, SEO, request-timeout and rate-limit tests passed. One additional integration test passed against disposable localhost Redis: 20 concurrent attempts across two limiter instances allowed exactly five, rejected 15, and allowed a fresh attempt after expiry. This verifies the actual Lua script and counter sharing, not a connection to hosted Upstash.

Rechecked all seven production pages, 66 internal link/fragment combinations and 224 local assets: all passed. Rechecked endpoint origin/type validation, field/honeypot rejection, contact/studio preview success, body-size rejection and 429/Retry-After behavior. A separate production SMTP-mode server without Redis returned the expected 503 before any mail could be sent. No external emails were sent by these follow-up tests. A follow-up scan of 40 public build text/code files found no copy of the configured SMTP credential.

The interactive browser connection remained unavailable. The owner subsequently authorized terminal Playwright checks. The completed [browser/mobile-layout review](browser-quality-2026-12-20.md) covers 49 page/viewport combinations, 122 interaction/motion/landscape/error checks and a separate slow-network check across Chromium and WebKit. The recorded browser defects were fixed and the final checks passed. Physical-device and live-deployment verification remain.

### Still open: dependency advisories

After compatible updates, `npm audit --omit=dev` reports website **7 entries (1 high, 6 moderate)** and CMS **28 entries (13 high, 15 moderate)**, with **zero critical entries** in both. These are affected dependency/parent entries, not independent vulnerabilities or evidence of exploitability.

Website findings remain in transitive tar 7 and css-what through the build toolchain. CMS findings include React Router 6, Zod 3, css-what, glob/minimatch and @hono/node-server dependencies. Compatible upstream releases are still needed; patched major versions cannot safely be substituted wholesale into the current Strapi/tooling dependency tree. In particular [tar 8 changes stream/callback APIs](https://github.com/isaacs/node-tar/releases/tag/v8.0.0). No forced major-version audit fix was applied. Keep this maintenance item open before public deployment, particularly before exposing the CMS.

Raw follow-up reports: `.local/quality-website-after.json`, `.local/quality-cms-after.json`, `.local/quality-fixed-api-report.json`, `.local/quality-http-report.json` and build logs under `.local/quality-fixed-*`.

## Baseline audit results

| Check | Result |
| --- | --- |
| Automated tests | All 16 email, SMTP and SEO tests passed. SMTP integration used a temporary localhost receiver. |
| Astro diagnostics | 0 errors, 0 warnings, 0 hints. |
| Production build | Node production build passed. |
| Public routes | All seven pages returned HTTP 200 from the production server. |
| Internal links | 66 unique internal link/fragment combinations checked; no broken targets found. |
| Assets | 224 local images, image variants, styles, scripts, preload resources and icons checked; all returned HTTP 200. |
| HTML accessibility structure | One H1 on every page; no duplicate IDs, missing form labels, unnamed buttons, missing image alt attributes or broken ARIA references found in server-rendered markup. This is not a full accessibility certification. |
| Enquiry endpoint | Wrong origin 403; unsupported content type 415; invalid phone 400; honeypot rejection 400; valid contact and studio submissions 201; oversize body 413; rate limit 429. |
| Test delivery | The endpoint checks used a separate production server with preview mode. No external email was sent by this audit. |
| Public credential scan | The configured SMTP password was not found in the 20 public text/code build files checked. The password was not printed. |
| Local SEO state | The final domain remains unset as requested. Local/unconfigured pages stay noindex. Production-domain and preview behavior were verified in the preceding SEO fixture checks. |

Raw results are saved locally in `.local/quality-http-report.json`, `.local/quality-api-report.json`, `.local/quality-script-budget.json`, `.local/qa-app-dependencies.json` and `.local/qa-cms-dependencies.json`.

## Baseline findings (status updated above)

### 1. Dependency maintenance before public deployment

`npm audit --omit=dev` reported the following affected-package entries:

| Application | Critical | High | Moderate | Total |
| --- | ---: | ---: | ---: | ---: |
| Website | 0 | 4 | 5 | 9 |
| CMS | 2 | 12 | 21 | 35 |

These counts include transitive/parent package entries and are not counts of independent exploitable flaws. The CMS critical flags include Vite and its Strapi parent. The upstream Vite advisory applies to a development server exposed to a network; the checked CMS configuration defaults to localhost. This does not establish that the current public website is exploitable. Dependency updates and a compatibility review are still needed before exposing the CMS or deploying the website. No forced audit fixes or dependency changes were applied.

Sources: [Vite maintainer advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7), [routing dependency maintainer advisory](https://github.com/pillarjs/path-to-regexp/security/advisories/GHSA-9wv6-86v2-598j).

### 2. Homepage animation controls

`src/scripts/home-motion.ts:23` starts the project-background slideshow automatically, without a user pause/resume control. Its hover-pause setting cannot be relied on because `.rd-projects-swiper` disables pointer events in `src/styles/home-redesign.css:635`. Add a keyboard-accessible pause/resume mechanism while retaining the design. The motion preference is read once on page load; changes to that preference do not update the homepage's JavaScript animations.

Reference: [W3C carousel animation guidance](https://www.w3.org/WAI/tutorials/carousels/animations/).

### 3. Shared rate limiting for the live host

The tested limiter works within one Node process, but `src/pages/api/enquiries.ts:9` keeps counters in an in-memory Map. It is not a shared limit across Vercel function instances or restarts. Use platform protection or shared storage when the production host is configured.

Reference: [Vercel guidance on serverless rate limiting](https://vercel.com/i/rate-limiting-algorithms).

### 4. Form request timeout

`src/scripts/project-brief.ts:102` does not set a client request timeout. If a request stays pending, the submit button remains busy until the browser resolves or rejects it. Add a bounded timeout and a clear retry message. This is a code-review finding; a stalled mobile-network session was not reproduced in the browser.

### 5. Homepage anchor offset

`src/scripts/home-motion.ts:245` uses a fixed 64px scroll offset, while the desktop header's minimum height is 72px. Read the actual header height so anchor destinations do not sit underneath the header on desktop or devices with safe-area insets. This is a source-level mismatch, not a screenshot-confirmed clipping failure.

## Performance evidence and remaining browser checks

The homepage's JavaScript budget is approximately 61.3 KiB gzipped, including inline scripts and static module dependencies; other pages are approximately 2.7–4.1 KiB. These are locally calculated compression estimates, not measured CDN transfers or Lighthouse scores. Referenced production assets were reachable, and responsive image variants are present.

The original interactive-browser attempt was partial. It has been superseded by the [completed Playwright review](browser-quality-2026-12-20.md), including screenshots, responsive sizes, keyboard interactions, reduced-motion switching, automated contrast scans, offline/timeouts and a simulated slow connection. The following original checklist is retained as historical context; refer to the newer review for completed coverage and its limits:

- Full visual checks at 320, 390, 768, 1280 and 1920px, including phone landscape.
- Complete keyboard operation and focus return for all dialogs, dropdowns, service disclosures and mobile navigation.
- Rendered contrast, zoom/reflow and reduced-motion switching on real devices.
- Slow-network behavior, Lighthouse/Core Web Vitals and real iPhone/Android testing.
- WhatsApp app handoff and live deployed enquiry delivery. The generated links point to the supplied number, but no messages were sent.

The old verification entries from before the homepage redesign do not replace these checks.

## Remaining project work

1. Resolve remaining upstream dependency advisories. Functional fixes and automated browser verification are complete; physical-device and live-deployment verification remain. Redis activation is deferred.
2. Complete physical-device, screen-reader and live-deployment checks; the automated Chromium/WebKit review is complete.
3. Expand CMS editing beyond portfolio projects; the current content can remain the launch baseline.
4. Add analytics and enquiry/WhatsApp conversion tracking if wanted for launch.
5. When deployment resumes: configure the domain and production environment, deploy, test live enquiry/WhatsApp, connect Search Console and submit the sitemap.
6. Configure production CMS/media storage, backups and recovery, then finish owner instructions and account handover.
