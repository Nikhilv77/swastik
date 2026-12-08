# Swastik content editor

The Strapi editor is a separate Node application. The first phase covers portfolio projects. The site uses the same Astro template for previews and published project pages.

## Set up locally

1. From this directory, run `npm ci`. Copy `.env.example` to `.env`. Generate a different random value for each blank secret, using `openssl rand -hex 32` for each value. `APP_KEYS` takes two comma-separated values. Set `SWASTIK_PREVIEW_SITE_URL` to the Astro origin you will use.
2. Run `npm run develop -- --no-open` and open [the editor](http://127.0.0.1:1337/admin). Register the local owner as the first administrator. The local database lives in `.tmp/`.
3. In **Settings → API Tokens**, create a custom token with only **find** and **findOne** for **Portfolio project**. In the site's private environment set `SWASTIK_CMS_URL` to the CMS origin, `SWASTIK_CMS_READ_TOKEN` to the token, and `SWASTIK_CMS_PREVIEW_SECRET` to the same secret used by Strapi. Restart Astro.

## Owner and authors

- The owner holds **Super Admin** and invites staff under **Settings → Administration panel → Users**.
- Use **Author** for staff who should create and edit their own drafts. The **Editor** role can also publish, so reserve it for approved publishers.
- In **Content Manager → Portfolio project**, save the draft and select **Open preview**. The owner publishes from the entry. The Projects page updates without a site rebuild.
- Label design studies **concept**. Add approved images and write alternative text in the Media Library. Keep the page address stable after publishing.

## Before staging

Resolve the CMS dependency audit findings before exposing it outside localhost. Configure the staging owner and storage, backups for the database and uploads, and HTTPS. The local upload provider serves files at public URLs, so use approved media for previews until private draft-media storage has been configured. Keep API tokens and preview secrets in private environment variables.
