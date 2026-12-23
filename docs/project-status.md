# Swastik project status

All seven pages in the [client brief](client-requirements.md) are built and editable in the local CMS. The remaining launch work covers client approval, live verification, hosting and handover.

## Built

| Page | Route | Current content |
| --- | --- | --- |
| Home | `/` | Execution approach, service overview, workflow, concept gallery and downloadable project brief |
| For Architects & Interior Designers | `/for-architects/` | Studio and site responsibilities, drawing revisions, weekly reporting, written approvals, payment milestones and an enquiry form |
| Services | `/services/` | All four service categories, quotation inputs, scope and exclusions, and specialist trade coordination |
| Our Process | `/process/` | Seven execution stages with the approvals and records teams receive from briefing to handover |
| Projects | `/projects/` | Courtyard House concept gallery and execution methodology, plus support for publishing approved work from the CMS |
| About | `/about/` | Founding purpose, roles and accountability, and service areas |
| Contact | `/contact/` | Enquiry form, brief download, service areas and configurable public contact links |

- **Enquiries** — Both forms passed browser checks for validation and submission feedback. Spam protection includes a honeypot and rate limiting. A production build delivered a test enquiry to a local SMTP server over TLS. The For Architects and Services pages have prefilled WhatsApp links.
- **Content editor** — All seven pages and shared Site settings support editing, draft previews and publishing. Portfolio entries support project details and galleries. [CMS progress](cms-progress.md) · [CMS setup](../cms/README.md)
- **Site and performance** — Shared navigation, the Swastik monogram and favicons, page titles and descriptions, responsive AVIF and WebP images, high-priority hero loading, and lazy loading for below-the-fold images. Local Home page transfers fell from 1,178 to 834 KiB on mobile and from 2,029 to 1,217 KiB on desktop.
- **Verification** — Earlier Chromium/WebKit checks predate the homepage redesign. The [20 December quality review](quality-review-2026-12-20.md) records the current results: 27 automated tests plus a disposable-Redis concurrency integration, diagnostics, Node/Vercel builds, seven production routes, 66 internal links and 224 assets passed. Motion controls, dynamic reduced motion, shared rate limiting, request timeout and scroll offsets are implemented. The subsequent [browser review](browser-quality-2026-12-20.md) passed 49 page/viewport combinations, 122 interaction/motion/landscape/error checks and a slow-network check in Chromium/WebKit after fixes. Physical-device/screen-reader/live-deployment verification, remaining upstream dependency advisories are still open.

Redis has been postponed at the owner's request. Enquiries retain basic process-local rate limiting and the honeypot, and no longer require hosted Redis. The current content is accepted as the launch baseline.

## Left before launch

1. **Prepare the production CMS.** Configure hosting, media storage, least-privilege editor access, automated backups and a recovery test.
2. **Address dependency advisories.** Review the remaining upstream website and CMS advisories before public deployment.
3. **Finish device verification.** Automated Chromium/WebKit desktop and mobile-layout checks pass. Real iPhone/Android keyboard, native select and touch behaviour, screen-reader checks and WhatsApp app handoff remain.
4. **Deploy and activate services when ready.** Configure the final domain, HTTPS and Vercel's private SMTP/public-contact settings. Verify deployed enquiry delivery and inbox receipt. Activate configured SEO, verify Search Console and submit the sitemap. Deployment remains on hold until requested. [Enquiry setup](live-enquiries.md) · [SEO setup](seo.md)
5. **Hand over.** Transfer account access and provide owner editing, maintenance and recovery instructions, with costs and support arrangements documented.

Analytics and enquiry/WhatsApp conversion tracking are optional additions. Shared Redis spam protection is deferred, not a current launch prerequisite.
