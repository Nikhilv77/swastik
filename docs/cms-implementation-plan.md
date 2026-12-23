# Complete CMS implementation plan

## Starting point

Strapi 5.67 is installed as a separate application under `cms/`. Portfolio projects already support drafts, publishing, signed previews and authenticated reads from Astro. The project's current public content is the accepted baseline.

At the start, most page copy and images were defined in Astro templates and local assets. Projects already read portfolio content at request time.

## Implementation checkpoint

All seven pages, shared Site settings and expanded portfolio entries are connected. The approved page copy is available in the local editor and the original images serve as defaults. See [CMS progress](cms-progress.md) for verification and remaining launch work.

## Target owner experience

- Seven clearly named page editors, plus shared site settings and portfolio projects.
- Edit copy, headings/emphasis, approved images and alternative text, public contact details, service areas, CTA labels and page SEO.
- Retain the existing layouts, colours, typography and animation hooks. Structured fields keep editing within each page's design.
- Save drafts, preview them and publish deliberately. Published updates should appear without a developer rebuilding the website.
- Start with the current approved content already populated, with a documented fallback when the CMS is unavailable.
- Private SMTP credentials, API tokens and infrastructure settings remain in private environment configuration.

## Content inventory

| Editor | Content to connect |
| --- | --- |
| Site settings | Public phone/email/WhatsApp/Instagram, service areas, shared navigation/CTA labels, footer copy, brand wording and default social metadata |
| Home | Hero headings/CTA/images, value statements, services overview, workflow, showcase/closing copy and enquiry-dialog wording |
| For Architects | Hero, studio/site responsibilities, reporting, scope and approvals, section images and enquiry introduction |
| Services | Hero, service categories and descriptions, scope/exclusions, coordination, engagement guidance, images and CTA copy |
| Process | Hero, phases, seven execution stages, phase images/notes, record examples and closing CTA |
| Projects page | Intro, gallery/concept wording, execution study copy and metadata |
| Portfolio project entries | Existing fields plus project type, approved location, gallery photos/alt/captions and execution challenges |
| About | Hero, founding story, team responsibilities, service-area copy, images and CTA |
| Contact | Intro, enquiry introduction, image and shared public contact settings |

## Implementation phases

1. **Models and baseline content:** reusable heading/image/CTA/list components; site settings and page schemas; validation and an idempotent import of current content. Back up any existing database/uploads before modifying real content.
2. **Website integration:** shared validated CMS reader, optional connection/fallbacks, media variants and dimensions, public metadata/contact integration, and request-time page rendering with an appropriate cache/update strategy.
3. **Editorial workflow:** extend draft preview to page/settings content, configure owner/editor permissions and media guidance, and verify publishing/unpublishing without draft leakage.
4. **Verification and handover:** test real draft/edit/preview/publish flows, missing images, CMS outages, empty fields and mobile layouts. Write concise owner editing instructions.

## Launch work

Production CMS hosting, persistent media storage, backups/recovery and account setup are a separate deployment step. Their timing depends on the selected provider and available accounts. The website is not to be published as part of the local CMS implementation unless separately requested.
