# Swastik project status

All seven pages in the [client brief](client-requirements.md) are built. The remaining launch work is client approval, live enquiries, owner editing, SEO, hosting and handover.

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
- **Projects editor** — Author drafts and previews, plus owner publishing and unpublishing, were tested locally. [CMS setup](../cms/README.md)
- **Site and performance** — Shared navigation, the Swastik monogram and favicons, page titles and descriptions, responsive AVIF and WebP images, high-priority hero loading, and lazy loading for below-the-fold images. Local Home page transfers fell from 1,178 to 834 KiB on mobile and from 2,029 to 1,217 KiB on desktop.
- **Verification** — All seven pages were checked in Chromium and WebKit at widths from 320 to 1920 px, with phone landscape and keyboard navigation checks. `npm run check` and `npm run build` passed on 9 December 2026.

## Left before launch

1. **Approve content.** Confirm the architect no-bypass wording, service areas, trade capabilities, subcontracting arrangements and verified business and team details. Keep the concept gallery available as the launch fallback until approved project material is ready.
2. **Connect live enquiries.** Confirm the business phone, inbox, authorised sender, WhatsApp number and Instagram. Configure SMTP, route the Home “Discuss a project” buttons to the live enquiry form, and verify inbox delivery and contact links on staging. The floating WhatsApp button is off for now. Confirm its launch setting with the client.
3. **Expand owner editing.** Add editing for page copy and images, services, contact details and service areas. Extend project entries with type, location where permitted, multiple photos and execution challenges as approved work becomes available.
4. **Finish SEO and analytics.** Add the public sitemap, `robots.txt`, canonical URLs where needed and local business structured data. Set up Search Console and analytics, including successful enquiry submissions and WhatsApp clicks.
5. **Verify launch and hand over.** Set up the domain, HTTPS, production CMS access, media storage and automated backups. Address CMS dependency findings and test recovery. Run final real-device, mobile-network, keyboard, contrast and broken-link checks. Transfer account access, document maintenance and recovery, train the owner, and confirm costs and post-launch support terms.
