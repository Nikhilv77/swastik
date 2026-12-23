# CMS implementation progress

## Connected and available locally

- **All seven pages** have editable copy, image slots and SEO fields. Home’s SEO fields are in Site settings. Home has independent desktop and mobile hero image slots, and Process has a separate image slot for each phase.
- **Site settings** covers brand wording, navigation labels, the header CTA, footer, public contact links and service areas.
- **Portfolio projects** support gallery photos and captions, project type, approved public location and execution challenges in addition to the existing project details.
- **Save and preview** shows unpublished edits through signed, temporary links. Published edits appear without a rebuild, normally within three seconds. Built-in copy and images serve as the fallback.

The [local editor](http://127.0.0.1:1337/admin) and [local website](http://127.0.0.1:4321/) are running. The migration backed up the local database and uploads, added six new baseline drafts, preserved the two existing entries and extended the existing website reader’s permissions. The owner account is present.

## Verified in isolation

33 automated tests and 21 real Strapi integration checks pass. The integration verifies populated editor fields, private draft previews, publication of copy and images across all seven pages, portfolio galleries, authenticated reads, unpublishing and outage fallback. The editor flow saves a draft and opens the Strapi preview with enquiry delivery disabled. The test uses a disposable database and fictional content.

The Astro and Strapi builds pass, including both the Node and Vercel adapters. The browser reports pass 49 page and viewport combinations, 58 interaction checks, 28 motion checks, 36 landscape, text-size and error checks, and one simulated slow-network check.

## Remaining CMS launch work

1. Configure the production CMS and persistent media storage after reviewing outstanding dependency advisories.
2. Set up staff accounts and verify their editing and publishing permissions, plus invitation and password-reset emails.
3. Automate database and media backups and verify recovery before launch.
