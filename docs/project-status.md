# Swastik project status

## Built

| Page | Route | Current content |
| --- | --- | --- |
| Home | `/` | Full-width hero, separate approach, workflow and Courtyard House sections, service cards and concept gallery |
| For Architects & Interior Designers | `/for-architects/` | Refined copy and paragraph sizing, plus a project enquiry with themed dropdowns and inline validation |
| Services | `/services/` | Editorial hero, expandable service scopes, trade coordination, when to involve Swastik and a project brief link. Copy is draft. |
| Our Process | `/process/` | Split hero, seven execution stages and the records teams receive at each phase, with a project enquiry link. Copy is draft. |
| Projects | `/projects/` | Panoramic introduction, published CMS projects, an interactive Courtyard House concept gallery and three execution details |
| About | `/about/` | Architectural hero, founding purpose, illustrated on-site roles and an enquiry section for the service area. Copy is draft and verified team details are pending. |
| Contact | `/contact/` | Responsive contact page with the shared For Architects form, brief downloads, service areas and configurable public contact links |

Shared navigation connects the seven pages with a short crossfade in supported browsers. The footer uses a solid background with grouped links and service areas. Contact and For Architects submit to a local test inbox in development, with validation, a spam trap and a rate limit. Both forms passed browser checks, and the production build delivered a dummy enquiry to a local SMTP server over TLS. Inline WhatsApp links use page-specific messages. The floating button is disabled for now. Home, Contact and For Architects offer brief downloads.

The local [Projects editor](../cms/README.md) supports photos, drafts and site previews. A demo author saved and previewed a draft. The demo owner published it, verified the mobile project page and took it offline with unpublish.

The supplied monogram is optimised for the shared header and footer, the once-per-browser home intro and the site favicons.

The Home hero uses a mobile crop and loads at high priority. Below-the-fold photos use lazy loading and responsive AVIF or WebP. Gallery detail images load when opened, and portfolio images use CMS sizes when supplied. In local production checks, the Home page loaded 834 KiB of assets on mobile and 1,217 KiB on desktop, down from 1,178 KiB and 2,029 KiB respectively.

Responsive checks cover all seven public pages from 320 to 1920 px in Chrome and WebKit, with interaction checks in phone landscape. Tablet layouts give the process, project gallery and enquiry forms more room. CMS project pages and draft previews wrap long captions.

## Next steps

Confirm the For Architects copy with Swastik and verify live enquiry delivery on staging.

1. Extend the editor to services and business details. Review dependency audit findings and set up owner access, media storage and backups before staging.
2. Confirm the business inbox, authorised sender, SMTP provider, staging hostname, phone, WhatsApp and Instagram. Verify delivery and links in staging and complete SEO and analytics.
3. Refine each page with final copy, verified team details and approved project material. Retest launch flows and hand over access and documentation.
